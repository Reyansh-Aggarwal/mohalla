/**
 * Supabase-backed implementation of `Repository`.
 *
 * Drops in behind the same interface the UI already uses against
 * `MockRepository`, so no screen changes. What it does differently:
 *
 * - No sign-in required for reads. The `anon` Supabase role is used directly;
 *   SELECT policies and table GRANTs allow it. No session is bootstrapped
 *   unless a write path explicitly needs one (claim/resolve/thank).
 * - Case creation (create_case RPC) accepts a nullable p_reporter_id so
 *   anonymous reporters need no session at all.
 * - Realtime: one channel per collection, reference-counted across listeners.
 *   On any change we debounce, re-fetch the full snapshot, and fan it out.
 * - After every successful write we also notify listeners optimistically.
 *
 * DB exceptions arrive as `PostgrestError`; `toRepositoryError` maps their coded
 * messages to in-voice `RepositoryError`s from `strings.data`.
 */

import type { RealtimeChannel } from "@supabase/supabase-js";

import { strings } from "@/lib/strings";
import type {
  Case,
  CaseStatus,
  CaseStatusEvent,
  Category,
  GeoLocation,
  MediaAsset,
  User,
} from "../types";
import type {
  CaseQuery,
  Listener,
  NewCaseInput,
  Repository,
  Unsubscribe,
  UserUpdate,
} from "../repository";
import { distanceMeters } from "../geo";
import { RepositoryError } from "../mock/MockRepository";
import { createSupabaseClient } from "./client";
import type { MohallaSupabaseClient } from "./client";
import type { Database } from "./database.types";
import { uploadMediaAsset } from "./storage";

/** Default radius for the dedup "already reported nearby?" check. */
const DEDUP_RADIUS_M = 200;

/** Debounce window before a realtime change triggers a re-fetch + fan-out. */
const REALTIME_DEBOUNCE_MS = 150;

/** Short backoff before retrying the profile fetch if the trigger is slow. */
const PROFILE_RETRY_MS = 300;

// Row helper aliases — keeps the mapping functions readable.
type CaseRow = Database["public"]["Tables"]["cases"]["Row"];
type CaseMediaRow = Database["public"]["Tables"]["case_media"]["Row"];
type CaseEventRow = Database["public"]["Tables"]["case_events"]["Row"];
type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

/** A case row joined with its media + events, as returned by the nested select. */
type CaseWithChildren = CaseRow & {
  case_media: CaseMediaRow[];
  case_events: CaseEventRow[];
};

/** The nested-select column list for a full case (row + media + events). */
const CASE_SELECT = "*, case_media(*), case_events(*)";

export class SupabaseRepository implements Repository {
  private readonly client: MohallaSupabaseClient;

  /** In-flight/settled session bootstrap; memoised so we sign in at most once.
   *  Only used for volunteer write paths (claim/resolve/thank). */
  private sessionPromise: Promise<string> | null = null;

  private caseListeners = new Set<Listener<Case>>();
  private userListeners = new Set<(user: User) => void>();

  // Reference-counted realtime channels (created on first listener, removed on
  // last unsubscribe). `pending` timers debounce the re-fetch fan-out.
  private caseChannel: RealtimeChannel | null = null;
  private userChannel: RealtimeChannel | null = null;
  private caseDebounce: ReturnType<typeof setTimeout> | null = null;
  private userDebounce: ReturnType<typeof setTimeout> | null = null;

  constructor(client?: MohallaSupabaseClient) {
    this.client = client ?? createSupabaseClient();
  }

  // ─── Session ───────────────────────────────────────────────────────────────

  /**
   * Ensure a session exists, returning the current user id. Memoised: concurrent
   * callers share one in-flight sign-in. On failure the memo is cleared so a
   * later call can retry.
   */
  private ensureSession(): Promise<string> {
    if (!this.sessionPromise) {
      this.sessionPromise = this.bootstrapSession().catch((err) => {
        this.sessionPromise = null;
        throw err;
      });
    }
    return this.sessionPromise;
  }

  private async bootstrapSession(): Promise<string> {
    const existing = await this.client.auth.getSession();
    const current = existing.data.session?.user.id;
    if (current) {
      return current;
    }
    const { data, error } = await this.client.auth.signInAnonymously();
    if (error || !data.user) {
      throw new RepositoryError(strings.data.notSignedIn);
    }
    return data.user.id;
  }

  // ─── Cases ───────────────────────────────────────────────────────────────

  async listCases(query?: CaseQuery): Promise<Case[]> {
    // No session needed — anon role has SELECT on cases via RLS.
    let builder = this.client
      .from("cases")
      .select(CASE_SELECT)
      .order("created_at", { ascending: false });

    // Server-side filters for the indexed columns.
    if (query?.category) {
      builder = builder.eq("category", query.category);
    }
    if (query?.status) {
      builder = builder.eq("status", query.status);
    }
    if (query?.sos !== undefined) {
      builder = builder.eq("sos", query.sos);
    }

    const { data, error } = await builder;
    if (error) {
      throw toRepositoryError(error);
    }
    let cases = (data as CaseWithChildren[]).map(mapCase);

    // Radius filter client-side (small volumes; matches the mock).
    if (query?.near && query.radiusMeters !== undefined) {
      const { near, radiusMeters } = query;
      cases = cases.filter(
        (c) => distanceMeters(near, c.location) <= radiusMeters,
      );
    }
    return cases;
  }

  async getCase(id: string): Promise<Case | null> {
    const { data, error } = await this.client
      .from("cases")
      .select(CASE_SELECT)
      .eq("id", id)
      .maybeSingle();
    if (error) {
      throw toRepositoryError(error);
    }
    return data ? mapCase(data as CaseWithChildren) : null;
  }

  async createCase(input: NewCaseInput): Promise<Case> {
    // For non-anonymous reports, try to get/create a session so we can link
    // the reporter. Anonymous reports skip the session entirely.
    let uid: string | null = null;
    if (!input.anonymous) {
      try {
        uid = await this.ensureSession();
      } catch {
        // If session fails, fall back to anonymous.
      }
    }

    // Upload media (if any) — uses the client key, no session required.
    const uploaded = await this.uploadAll(uid ?? "anon", input.media);
    const mediaJson = uploaded.map((m, position) => ({
      kind: m.kind,
      uri: m.uri,
      position,
    }));

    const { data, error } = await this.client.rpc("create_case", {
      p_category: input.category,
      p_sos: input.sos,
      p_lat: input.location.lat,
      p_lng: input.location.lng,
      p_address: input.location.address ?? "",
      p_description: input.description,
      p_anonymous: input.anonymous,
      p_reporter_id: uid,
      p_media: mediaJson,
    });
    if (error) {
      throw toRepositoryError(error);
    }

    const created = await this.refetchCase(data.id);
    await this.notifyCases();
    return created;
  }

  async findNearbyCases(
    location: GeoLocation,
    radiusMeters: number = DEDUP_RADIUS_M,
  ): Promise<Case[]> {
    const { data, error } = await this.client
      .from("cases")
      .select(CASE_SELECT)
      .neq("status", "resolved")
      .order("created_at", { ascending: false });
    if (error) {
      throw toRepositoryError(error);
    }
    return (data as CaseWithChildren[])
      .map(mapCase)
      .filter((c) => distanceMeters(location, c.location) <= radiusMeters)
      .sort(
        (a, b) =>
          distanceMeters(location, a.location) -
          distanceMeters(location, b.location),
      );
  }

  async claimCase(caseId: string, _volunteerId: string): Promise<Case> {
    await this.ensureSession();
    const { data, error } = await this.client.rpc("claim_case", {
      p_case_id: caseId,
    });
    if (error) {
      throw toRepositoryError(error);
    }
    const claimed = await this.refetchCase(data.id);
    await this.notifyCases();
    return claimed;
  }

  async updateCaseStatus(
    caseId: string,
    status: CaseStatus,
    _actorId: string | null,
    note?: string,
  ): Promise<Case> {
    await this.ensureSession();
    const { data, error } = await this.client.rpc("update_case_status", {
      p_case_id: caseId,
      p_status: status,
      ...(note !== undefined ? { p_note: note } : {}),
    });
    if (error) {
      throw toRepositoryError(error);
    }
    const updated = await this.refetchCase(data.id);
    await this.notifyCases();
    return updated;
  }

  async resolveCase(
    caseId: string,
    _volunteerId: string,
    proofUri: string,
    note?: string,
  ): Promise<Case> {
    const uid = await this.ensureSession();
    // Ensure the proof photo is hosted before we record its URL.
    const [proof] = await this.uploadAll(uid, [{ kind: "photo", uri: proofUri }]);
    const { data, error } = await this.client.rpc("resolve_case", {
      p_case_id: caseId,
      p_proof_uri: proof?.uri ?? proofUri,
      ...(note !== undefined ? { p_note: note } : {}),
    });
    if (error) {
      throw toRepositoryError(error);
    }
    const resolved = await this.refetchCase(data.id);
    await this.notifyCases();
    return resolved;
  }

  async thankVolunteer(caseId: string): Promise<Case> {
    await this.ensureSession();
    const { data, error } = await this.client.rpc("thank_volunteer", {
      p_case_id: caseId,
    });
    if (error) {
      throw toRepositoryError(error);
    }
    const thanked = await this.refetchCase(data.id);
    await this.notifyCases();
    return thanked;
  }

  async listMyReports(userId: string): Promise<Case[]> {
    const { data, error } = await this.client
      .from("cases")
      .select(CASE_SELECT)
      .eq("reporter_id", userId)
      .order("created_at", { ascending: false });
    if (error) {
      throw toRepositoryError(error);
    }
    return (data as CaseWithChildren[]).map(mapCase);
  }

  async listClaimedCases(volunteerId: string): Promise<Case[]> {
    const { data, error } = await this.client
      .from("cases")
      .select(CASE_SELECT)
      .eq("claimed_by", volunteerId)
      .order("created_at", { ascending: false });
    if (error) {
      throw toRepositoryError(error);
    }
    return (data as CaseWithChildren[]).map(mapCase);
  }

  subscribeCases(listener: Listener<Case>): Unsubscribe {
    this.caseListeners.add(listener);
    this.ensureCaseChannel();
    let active = true;
    return () => {
      if (!active) {
        return;
      }
      active = false;
      this.caseListeners.delete(listener);
      this.teardownCaseChannelIfIdle();
    };
  }

  // ─── Current user ────────────────────────────────────────────────────────

  async getCurrentUser(): Promise<User> {
    const uid = await this.ensureSession();
    const profile = await this.fetchProfile(uid);
    if (profile) {
      return mapUser(profile);
    }
    // The auto-create trigger may not have landed yet — back off once.
    await delay(PROFILE_RETRY_MS);
    const retry = await this.fetchProfile(uid);
    if (!retry) {
      throw new RepositoryError(strings.data.profileNotFound);
    }
    return mapUser(retry);
  }

  async updateCurrentUser(update: UserUpdate): Promise<User> {
    const uid = await this.ensureSession();
    const patch: Database["public"]["Tables"]["profiles"]["Update"] = {};
    if (update.name !== undefined) {
      patch.name = update.name;
    }
    if (update.isVolunteer !== undefined) {
      patch.is_volunteer = update.isVolunteer;
    }
    const { data, error } = await this.client
      .from("profiles")
      .update(patch)
      .eq("id", uid)
      .select("*")
      .single();
    if (error) {
      throw toRepositoryError(error);
    }
    const user = mapUser(data as ProfileRow);
    this.userListeners.forEach((l) => l(user));
    return user;
  }

  async getUser(id: string): Promise<User | null> {
    const profile = await this.fetchProfile(id);
    return profile ? mapUser(profile) : null;
  }

  subscribeCurrentUser(listener: (user: User) => void): Unsubscribe {
    this.userListeners.add(listener);
    void this.ensureUserChannel();
    let active = true;
    return () => {
      if (!active) {
        return;
      }
      active = false;
      this.userListeners.delete(listener);
      this.teardownUserChannelIfIdle();
    };
  }



  // ─── Internal fetch helpers ────────────────────────────────────────────────

  private async refetchCase(id: string): Promise<Case> {
    const found = await this.getCase(id);
    if (!found) {
      throw new RepositoryError(strings.data.caseNotFound);
    }
    return found;
  }


  private async fetchProfile(id: string): Promise<ProfileRow | null> {
    const { data, error } = await this.client
      .from("profiles")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) {
      throw toRepositoryError(error);
    }
    return data ?? null;
  }

  private async uploadAll(
    uid: string,
    media: MediaAsset[],
  ): Promise<MediaAsset[]> {
    try {
      return await Promise.all(
        media.map((asset) => uploadMediaAsset(this.client, uid, asset)),
      );
    } catch {
      throw new RepositoryError(strings.data.uploadFailed);
    }
  }

  // ─── Listener fan-out (optimistic, mirrors the mock) ───────────────────────

  private async notifyCases(): Promise<void> {
    if (this.caseListeners.size === 0) {
      return;
    }
    try {
      const snapshot = await this.listCases();
      this.caseListeners.forEach((l) => l(snapshot));
    } catch {
      // A failed refresh must not break the write that triggered it.
    }
  }


  private async notifyCurrentUser(): Promise<void> {
    if (this.userListeners.size === 0) {
      return;
    }
    try {
      const user = await this.getCurrentUser();
      this.userListeners.forEach((l) => l(user));
    } catch {
      // Non-fatal.
    }
  }

  // ─── Realtime channels (reference-counted) ─────────────────────────────────

  private ensureCaseChannel(): void {
    if (this.caseChannel) {
      return;
    }
    const channel = this.client.channel("mohalla:cases");
    for (const table of ["cases", "case_events", "case_media"]) {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        () => this.scheduleCaseRefetch(),
      );
    }
    channel.subscribe();
    this.caseChannel = channel;
  }

  private scheduleCaseRefetch(): void {
    if (this.caseDebounce) {
      clearTimeout(this.caseDebounce);
    }
    this.caseDebounce = setTimeout(() => {
      this.caseDebounce = null;
      void this.notifyCases();
    }, REALTIME_DEBOUNCE_MS);
  }

  private teardownCaseChannelIfIdle(): void {
    if (this.caseListeners.size > 0 || !this.caseChannel) {
      return;
    }
    if (this.caseDebounce) {
      clearTimeout(this.caseDebounce);
      this.caseDebounce = null;
    }
    void this.client.removeChannel(this.caseChannel);
    this.caseChannel = null;
  }


  private async ensureUserChannel(): Promise<void> {
    if (this.userChannel) {
      return;
    }
    const uid = await this.ensureSession();
    if (this.userChannel) {
      return;
    }
    const channel = this.client.channel("mohalla:profile");
    channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "profiles", filter: `id=eq.${uid}` },
      () => this.scheduleUserRefetch(),
    );
    channel.subscribe();
    this.userChannel = channel;
  }

  private scheduleUserRefetch(): void {
    if (this.userDebounce) {
      clearTimeout(this.userDebounce);
    }
    this.userDebounce = setTimeout(() => {
      this.userDebounce = null;
      void this.notifyCurrentUser();
    }, REALTIME_DEBOUNCE_MS);
  }

  private teardownUserChannelIfIdle(): void {
    if (this.userListeners.size > 0 || !this.userChannel) {
      return;
    }
    if (this.userDebounce) {
      clearTimeout(this.userDebounce);
      this.userDebounce = null;
    }
    void this.client.removeChannel(this.userChannel);
    this.userChannel = null;
  }
}

// ─── Row → domain mapping ────────────────────────────────────────────────────

function mapCase(row: CaseWithChildren): Case {
  const media: MediaAsset[] = [...row.case_media]
    .sort((a, b) => a.position - b.position)
    .map((m) => ({ kind: m.kind, uri: m.uri }));

  const statusEvents: CaseStatusEvent[] = [...row.case_events]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((e) => ({
      status: e.status,
      timestamp: e.created_at,
      actorId: e.actor_id,
      ...(e.note !== null ? { note: e.note } : {}),
    }));

  const location: GeoLocation = {
    lat: row.lat,
    lng: row.lng,
    ...(row.address !== null ? { address: row.address } : {}),
  };

  return {
    id: row.id,
    category: row.category as Category,
    sos: row.sos,
    media,
    location,
    description: row.description,
    anonymous: row.anonymous,
    reporterId: row.reporter_id,
    claimedBy: row.claimed_by,
    status: row.status,
    statusEvents,
    resolutionProofUri: row.resolution_proof_uri,
    thanked: row.thanked,
    createdAt: row.created_at,
  };
}

function mapUser(row: ProfileRow): User {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    isVolunteer: row.is_volunteer,
    volunteerVerified: row.volunteer_verified,
    impact: {
      reportsMade: row.reports_made,
      casesResolved: row.cases_resolved,
      animalsHelped: row.animals_helped,
    },
  };
}


// ─── Error mapping ───────────────────────────────────────────────────────────

/**
 * Map a Postgrest/DB error to an in-voice `RepositoryError`. The guarded RPCs
 * raise coded exceptions whose text arrives in `error.message`; we match those
 * codes and fall back to a plain generic sentence for anything else.
 */
function toRepositoryError(error: { message: string }): RepositoryError {
  const message = error.message ?? "";
  const mapped = ERROR_MESSAGE_MAP.find((entry) => message.includes(entry.code));
  return new RepositoryError(mapped ? mapped.text : strings.data.generic);
}

/** DB exception token → in-voice message. Order-insensitive (first match wins). */
const ERROR_MESSAGE_MAP: { code: string; text: string }[] = [
  { code: "already_claimed", text: strings.data.alreadyClaimed },
  { code: "not_volunteer", text: strings.data.notVolunteer },
  { code: "already_resolved", text: strings.data.alreadyResolved },
  { code: "not_claimer", text: strings.data.notClaimer },
  { code: "not_reporter", text: strings.data.notReporter },
  { code: "not_resolved", text: strings.data.notResolved },
  { code: "not_authorized", text: strings.data.notAuthorized },
  { code: "not_authenticated", text: strings.data.notSignedIn },
  { code: "not_found", text: strings.data.caseNotFound },
  { code: "use_resolve_case", text: strings.data.notAuthorized },
];

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));
