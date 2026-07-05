/**
 * The `Repository` interface — the ONLY data surface the UI may touch
 * (CLAUDE.md convention). Screens depend on this, never on any concrete
 * implementation. `MockRepository` satisfies it now; a Supabase-backed one
 * drops in behind the same interface later with zero screen changes.
 *
 * Everything is async (returns Promises) so the mock's synchronous in-memory
 * work and Supabase's network calls are indistinguishable to callers.
 *
 * Realtime: each mutable collection exposes a `subscribe(...)` that registers a
 * listener and returns an `Unsubscribe`. The mock fires listeners on every
 * write so screens feel "live"; the Supabase impl maps these to realtime
 * channels. Listeners receive the fresh full collection — screens re-render off
 * it without a manual refetch.
 */

import type {
  Case,
  CaseStatus,
  Category,
  FeedComment,
  FeedPost,
  GeoLocation,
  MediaAsset,
  User,
} from "./types";

/** Unregister a previously registered listener. Idempotent. */
export type Unsubscribe = () => void;

/** A change listener for a collection. Receives the fresh full snapshot. */
export type Listener<T> = (items: T[]) => void;

/**
 * Filters for listing cases. All optional and AND-combined. `radius` requires
 * `near`; "nearby" is radius-based around a point (prompt.md, 3–5 km default in
 * the map/dashboard, tighter for dedup).
 */
export type CaseQuery = {
  category?: Category;
  status?: CaseStatus;
  /** Only SOS cases when true, only non-SOS when false, all when omitted. */
  sos?: boolean;
  /** Centre point for a radius filter. */
  near?: GeoLocation;
  /** Radius in metres around `near`. Ignored unless `near` is set. */
  radiusMeters?: number;
};

/** Everything needed to file a new report. The repository assigns id, status,
 *  the initial status event, and timestamps. */
export type NewCaseInput = {
  category: Category;
  sos: boolean;
  media: MediaAsset[];
  location: GeoLocation;
  description: string;
  anonymous: boolean;
  /** Null when `anonymous`; otherwise the reporter's user id. */
  reporterId: string | null;
};

/** Fields a user may edit about themselves (profile + role toggle). */
export type UserUpdate = {
  name?: string;
  isVolunteer?: boolean;
};

export interface Repository {
  // ─── Cases ─────────────────────────────────────────────────────────────
  /** List cases matching the query (all cases when omitted), newest first. */
  listCases(query?: CaseQuery): Promise<Case[]>;
  /** Fetch one case by id, or null if it doesn't exist. */
  getCase(id: string): Promise<Case | null>;
  /** File a new report. Returns the created case (with assigned id + first
   *  status event). Notifies case listeners. */
  createCase(input: NewCaseInput): Promise<Case>;
  /**
   * Dedup helper: find open (unresolved) cases near a point, for the
   * "may already be reported nearby" prompt before submit. Defaults to a tight
   * 200 m radius. Returns nearest first.
   */
  findNearbyCases(
    location: GeoLocation,
    radiusMeters?: number,
  ): Promise<Case[]>;
  /** Volunteer claims a case. Sets `claimedBy`, moves reported → acknowledged,
   *  appends a status event. Rejects if already claimed by someone else. */
  claimCase(caseId: string, volunteerId: string): Promise<Case>;
  /** Move a case to a new status with an optional note. Appends a status
   *  event. Used for acknowledged and for notes on the way. */
  updateCaseStatus(
    caseId: string,
    status: CaseStatus,
    actorId: string | null,
    note?: string,
  ): Promise<Case>;
  /** Resolve a case with an "after" proof photo. Sets status resolved, stores
   *  the proof uri, appends the event, and bumps the volunteer's impact. */
  resolveCase(
    caseId: string,
    volunteerId: string,
    proofUri: string,
    note?: string,
  ): Promise<Case>;
  /** Reporter thanks the volunteer who resolved the case (kudos loop). Sets
   *  `thanked`. No-op-safe if already thanked. */
  thankVolunteer(caseId: string): Promise<Case>;
  /** Cases reported by a given user, newest first. */
  listMyReports(userId: string): Promise<Case[]>;
  /** Cases a given volunteer has claimed, newest first. */
  listClaimedCases(volunteerId: string): Promise<Case[]>;
  /** Subscribe to the cases collection. Fires on every case write. */
  subscribeCases(listener: Listener<Case>): Unsubscribe;

  // ─── Current user ──────────────────────────────────────────────────────
  /** The signed-in user for this session (mock: a fixed seeded user). */
  getCurrentUser(): Promise<User>;
  /** Update the current user (profile edits, volunteer role toggle). Returns
   *  the updated user and notifies user listeners. */
  updateCurrentUser(update: UserUpdate): Promise<User>;
  /** Fetch any user by id (e.g. the volunteer who claimed a case), or null. */
  getUser(id: string): Promise<User | null>;
  /** Subscribe to current-user changes (role toggle, impact updates). */
  subscribeCurrentUser(listener: (user: User) => void): Unsubscribe;

  // ─── Community feed ────────────────────────────────────────────────────
  /** List feed posts, newest first. */
  listFeed(): Promise<FeedPost[]>;
  /** Compose a new post. Returns the created post and notifies feed listeners. */
  createPost(input: { authorId: string; text: string; media?: MediaAsset }): Promise<FeedPost>;
  /** Toggle the current user's like on a post. Returns the updated post. */
  toggleLike(postId: string, userId: string): Promise<FeedPost>;
  /** Add a comment to a post. Returns the created comment. */
  addComment(postId: string, authorId: string, text: string): Promise<FeedComment>;
  /** Subscribe to the feed collection. Fires on post/like/comment writes. */
  subscribeFeed(listener: Listener<FeedPost>): Unsubscribe;
}
