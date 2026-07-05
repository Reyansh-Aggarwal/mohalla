/**
 * In-memory implementation of `Repository`, seeded with a believable Pune
 * neighbourhood (see seed.ts). Screens run fully against this now; a Supabase
 * implementation drops in behind the same interface later.
 *
 * Behaviour that matters for the UI:
 * - Every write mutates in-memory state and notifies the relevant listeners
 *   with a fresh snapshot, so screens feel "live" (maps to Supabase realtime
 *   later). Reads return deep-ish copies so callers can't mutate our store.
 * - A tiny artificial latency makes loading states real during development.
 * - IDs are minted in the branded human-readable format (MOH-####, etc.).
 */

import type {
  Case,
  CaseStatus,
  FeedComment,
  FeedPost,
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
import { distanceMeters, isWithin } from "../geo";
import { CURRENT_USER_ID, seedCases, seedFeed, seedUsers } from "./seed";

/** Default radius for the dedup "already reported nearby?" check. */
const DEDUP_RADIUS_M = 200;

/** Small artificial latency so loading states are exercised in development. */
const LATENCY_MS = 220;

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/** Structured clone with a JSON fallback (our data is plain + serialisable). */
function clone<T>(value: T): T {
  if (typeof structuredClone === "function") {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

const nowIso = (): string => new Date().toISOString();

/** An error the UI can surface directly (message is already in-voice-safe). */
export class RepositoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RepositoryError";
  }
}

export class MockRepository implements Repository {
  private cases: Case[];
  private users: User[];
  private feed: FeedPost[];
  private currentUserId: string;

  private caseListeners = new Set<Listener<Case>>();
  private feedListeners = new Set<Listener<FeedPost>>();
  private userListeners = new Set<(user: User) => void>();

  /** Monotonic counters for minting new ids above the seeded range. */
  private caseSeq: number;
  private postSeq: number;
  private commentSeq: number;

  constructor() {
    this.cases = clone(seedCases);
    this.users = clone(seedUsers);
    this.feed = clone(seedFeed);
    this.currentUserId = CURRENT_USER_ID;

    this.caseSeq = maxNumericSuffix(this.cases.map((c) => c.id));
    this.postSeq = maxNumericSuffix(this.feed.map((p) => p.id));
    this.commentSeq = maxNumericSuffix(
      this.feed.flatMap((p) => p.comments.map((c) => c.id)),
    );
  }

  // ─── Cases ───────────────────────────────────────────────────────────────

  async listCases(query?: CaseQuery): Promise<Case[]> {
    await delay(LATENCY_MS);
    const matched = this.cases.filter((c) => matchesQuery(c, query));
    return sortByCreatedDesc(matched).map(clone);
  }

  async getCase(id: string): Promise<Case | null> {
    await delay(LATENCY_MS);
    const found = this.cases.find((c) => c.id === id);
    return found ? clone(found) : null;
  }

  async createCase(input: NewCaseInput): Promise<Case> {
    await delay(LATENCY_MS);
    const created: Case = {
      id: this.mintId("MOH", ++this.caseSeq),
      category: input.category,
      sos: input.sos,
      media: clone(input.media),
      location: clone(input.location),
      description: input.description,
      anonymous: input.anonymous,
      reporterId: input.anonymous ? null : input.reporterId,
      claimedBy: null,
      status: "reported",
      statusEvents: [
        {
          status: "reported",
          timestamp: nowIso(),
          actorId: input.anonymous ? null : input.reporterId,
        },
      ],
      resolutionProofUri: null,
      thanked: false,
      createdAt: nowIso(),
    };
    this.cases.unshift(created);
    if (!input.anonymous && input.reporterId) {
      this.bumpImpact(input.reporterId, { reportsMade: 1 });
    }
    this.notifyCases();
    return clone(created);
  }

  async findNearbyCases(
    location: GeoLocation,
    radiusMeters: number = DEDUP_RADIUS_M,
  ): Promise<Case[]> {
    await delay(LATENCY_MS);
    const open = this.cases.filter(
      (c) => c.status !== "resolved" && isWithin(location, c.location, radiusMeters),
    );
    return open
      .sort(
        (a, b) =>
          distanceMeters(location, a.location) -
          distanceMeters(location, b.location),
      )
      .map(clone);
  }

  async claimCase(caseId: string, volunteerId: string): Promise<Case> {
    await delay(LATENCY_MS);
    const c = this.requireCase(caseId);
    if (c.claimedBy && c.claimedBy !== volunteerId) {
      throw new RepositoryError("Someone just claimed this case.");
    }
    c.claimedBy = volunteerId;
    if (c.status === "reported") {
      c.status = "acknowledged";
      c.statusEvents.push({
        status: "acknowledged",
        timestamp: nowIso(),
        actorId: volunteerId,
      });
    }
    this.notifyCases();
    return clone(c);
  }

  async updateCaseStatus(
    caseId: string,
    status: CaseStatus,
    actorId: string | null,
    note?: string,
  ): Promise<Case> {
    await delay(LATENCY_MS);
    const c = this.requireCase(caseId);
    c.status = status;
    c.statusEvents.push({
      status,
      timestamp: nowIso(),
      actorId,
      ...(note !== undefined ? { note } : {}),
    });
    this.notifyCases();
    return clone(c);
  }

  async resolveCase(
    caseId: string,
    volunteerId: string,
    proofUri: string,
    note?: string,
  ): Promise<Case> {
    await delay(LATENCY_MS);
    const c = this.requireCase(caseId);
    c.claimedBy = volunteerId;
    c.status = "resolved";
    c.resolutionProofUri = proofUri;
    c.statusEvents.push({
      status: "resolved",
      timestamp: nowIso(),
      actorId: volunteerId,
      ...(note !== undefined ? { note } : {}),
    });
    this.bumpImpact(volunteerId, { casesResolved: 1, animalsHelped: 1 });
    this.notifyCases();
    return clone(c);
  }

  async thankVolunteer(caseId: string): Promise<Case> {
    await delay(LATENCY_MS);
    const c = this.requireCase(caseId);
    c.thanked = true;
    this.notifyCases();
    return clone(c);
  }

  async listMyReports(userId: string): Promise<Case[]> {
    await delay(LATENCY_MS);
    const mine = this.cases.filter((c) => c.reporterId === userId);
    return sortByCreatedDesc(mine).map(clone);
  }

  async listClaimedCases(volunteerId: string): Promise<Case[]> {
    await delay(LATENCY_MS);
    const claimed = this.cases.filter((c) => c.claimedBy === volunteerId);
    return sortByCreatedDesc(claimed).map(clone);
  }

  subscribeCases(listener: Listener<Case>): Unsubscribe {
    this.caseListeners.add(listener);
    return () => {
      this.caseListeners.delete(listener);
    };
  }

  // ─── Current user ────────────────────────────────────────────────────────

  async getCurrentUser(): Promise<User> {
    await delay(LATENCY_MS);
    return clone(this.requireUser(this.currentUserId));
  }

  async updateCurrentUser(update: UserUpdate): Promise<User> {
    await delay(LATENCY_MS);
    const user = this.requireUser(this.currentUserId);
    if (update.name !== undefined) {
      user.name = update.name;
    }
    if (update.isVolunteer !== undefined) {
      user.isVolunteer = update.isVolunteer;
    }
    this.notifyCurrentUser();
    return clone(user);
  }

  async getUser(id: string): Promise<User | null> {
    await delay(LATENCY_MS);
    const found = this.users.find((u) => u.id === id);
    return found ? clone(found) : null;
  }

  subscribeCurrentUser(listener: (user: User) => void): Unsubscribe {
    this.userListeners.add(listener);
    return () => {
      this.userListeners.delete(listener);
    };
  }

  // ─── Feed ──────────────────────────────────────────────────────────────

  async listFeed(): Promise<FeedPost[]> {
    await delay(LATENCY_MS);
    return sortByCreatedDesc(this.feed).map(clone);
  }

  async createPost(input: {
    authorId: string;
    text: string;
    media?: MediaAsset;
  }): Promise<FeedPost> {
    await delay(LATENCY_MS);
    const post: FeedPost = {
      id: this.mintId("FED", ++this.postSeq),
      authorId: input.authorId,
      text: input.text,
      ...(input.media ? { media: clone(input.media) } : {}),
      likes: [],
      comments: [],
      createdAt: nowIso(),
    };
    this.feed.unshift(post);
    this.notifyFeed();
    return clone(post);
  }

  async toggleLike(postId: string, userId: string): Promise<FeedPost> {
    await delay(LATENCY_MS);
    const post = this.requirePost(postId);
    const idx = post.likes.indexOf(userId);
    if (idx >= 0) {
      post.likes.splice(idx, 1);
    } else {
      post.likes.push(userId);
    }
    this.notifyFeed();
    return clone(post);
  }

  async addComment(
    postId: string,
    authorId: string,
    text: string,
  ): Promise<FeedComment> {
    await delay(LATENCY_MS);
    const post = this.requirePost(postId);
    const comment: FeedComment = {
      id: this.mintId("CMT", ++this.commentSeq),
      authorId,
      text,
      createdAt: nowIso(),
    };
    post.comments.push(comment);
    this.notifyFeed();
    return clone(comment);
  }

  subscribeFeed(listener: Listener<FeedPost>): Unsubscribe {
    this.feedListeners.add(listener);
    return () => {
      this.feedListeners.delete(listener);
    };
  }

  // ─── Internals ─────────────────────────────────────────────────────────

  private requireCase(id: string): Case {
    const found = this.cases.find((c) => c.id === id);
    if (!found) {
      throw new RepositoryError("That case couldn't be found.");
    }
    return found;
  }

  private requireUser(id: string): User {
    const found = this.users.find((u) => u.id === id);
    if (!found) {
      throw new RepositoryError("That profile couldn't be found.");
    }
    return found;
  }

  private requirePost(id: string): FeedPost {
    const found = this.feed.find((p) => p.id === id);
    if (!found) {
      throw new RepositoryError("That post couldn't be found.");
    }
    return found;
  }

  private bumpImpact(userId: string, delta: Partial<User["impact"]>): void {
    const user = this.users.find((u) => u.id === userId);
    if (!user) {
      return;
    }
    user.impact = {
      reportsMade: user.impact.reportsMade + (delta.reportsMade ?? 0),
      casesResolved: user.impact.casesResolved + (delta.casesResolved ?? 0),
      animalsHelped: user.impact.animalsHelped + (delta.animalsHelped ?? 0),
    };
    if (userId === this.currentUserId) {
      this.notifyCurrentUser();
    }
  }

  private mintId(prefix: string, n: number): string {
    return `${prefix}-${String(n).padStart(4, "0")}`;
  }

  private notifyCases(): void {
    const snapshot = sortByCreatedDesc(this.cases).map(clone);
    this.caseListeners.forEach((l) => {
      l(snapshot.map(clone));
    });
  }

  private notifyFeed(): void {
    const snapshot = sortByCreatedDesc(this.feed).map(clone);
    this.feedListeners.forEach((l) => {
      l(snapshot.map(clone));
    });
  }

  private notifyCurrentUser(): void {
    const user = this.users.find((u) => u.id === this.currentUserId);
    if (!user) {
      return;
    }
    this.userListeners.forEach((l) => {
      l(clone(user));
    });
  }
}

// ─── Free helpers ──────────────────────────────────────────────────────────

function matchesQuery(c: Case, query?: CaseQuery): boolean {
  if (!query) {
    return true;
  }
  if (query.category && c.category !== query.category) {
    return false;
  }
  if (query.status && c.status !== query.status) {
    return false;
  }
  if (query.sos !== undefined && c.sos !== query.sos) {
    return false;
  }
  if (query.near && query.radiusMeters !== undefined) {
    if (!isWithin(query.near, c.location, query.radiusMeters)) {
      return false;
    }
  }
  return true;
}

function sortByCreatedDesc<T extends { createdAt: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Largest numeric suffix across ids like "MOH-0042" → 42; 0 if none. */
function maxNumericSuffix(ids: string[]): number {
  return ids.reduce((max, id) => {
    const match = /-(\d+)$/.exec(id);
    const n = match ? Number.parseInt(match[1] ?? "0", 10) : 0;
    return n > max ? n : max;
  }, 0);
}
