/**
 * Mohalla domain models — the typed shapes every later phase builds against.
 *
 * These are the contract. Screens read and write these through the
 * `Repository` interface only (never the mock directly); the future Supabase
 * implementation returns these exact shapes. Keep them pure data: no methods,
 * no UI concerns, no framework types.
 *
 * Conventions:
 * - All timestamps are ISO 8601 strings (e.g. "2026-07-01T09:14:00.000Z").
 * - IDs are short and human-readable because they render in IBM Plex Mono
 *   (CLAUDE.md branding). Cases: "MOH-0042". Users: "USR-0007".
 * - `null` means "known to be absent" (anonymous reporter, unclaimed case);
 *   we avoid `undefined` on stored fields so the mock and Supabase agree.
 */

/**
 * What kind of animal issue is being reported. Drives the map pin, the report
 * flow, and filtering. `dead` is included plainly — it's a real, common report
 * that needs dignified handling, not hidden.
 */
export type Category = "injured" | "abuse" | "stray_hazard" | "dead";

/**
 * The lifecycle of a case: reported → acknowledged → resolved. This is the
 * source of truth for the animated status timeline.
 *
 * SOS is deliberately NOT a status — it's an urgency flag on the case (`sos`),
 * so an emergency can move through the same reported/acknowledged/resolved
 * lifecycle while still fanning out to nearby volunteers. (Note: the UI-layer
 * `StatusBadge` in `src/ui` has its own display union that adds "sos" as a
 * badge tone; that is a rendering concern, distinct from this domain status.)
 */
export type CaseStatus = "reported" | "acknowledged" | "resolved";

/** A point on the map, with an optional human-readable label for display. */
export type GeoLocation = {
  lat: number;
  lng: number;
  /** e.g. "Near Kalyani Nagar bridge, Pune". Optional — coords always exist. */
  address?: string;
};

/**
 * A single attached photo or short video. `uri` is a remote/placeholder URL in
 * the mock; in production it's a Supabase storage URL. `kind` lets the gallery
 * pick the right renderer.
 */
export type MediaAsset = {
  kind: "photo" | "video";
  uri: string;
};

/**
 * One entry in a case's status history. Every transition appends an event, so
 * the timeline can be reconstructed and animated. The first event (reported) is
 * created with the case.
 */
export type CaseStatusEvent = {
  status: CaseStatus;
  /** ISO timestamp of the transition. */
  timestamp: string;
  /** User id who caused the transition, or null for the anonymous reporter. */
  actorId: string | null;
  /** Optional human note ("On my way", "Handed to Anaya shelter"). */
  note?: string;
};

/**
 * A reported animal issue — the core object of the app. Flows from a reporter's
 * three taps onto the live map, gets claimed by a volunteer, and lands as a
 * resolved case with proof and thanks.
 */
export type Case = {
  /** Human-readable id, e.g. "MOH-0042". Renders in mono. */
  id: string;
  category: Category;
  /** Emergency flag. An SOS still has a normal `status`; this just marks urgency. */
  sos: boolean;
  /** Photos/videos attached at report time. May be empty for a quick SOS. */
  media: MediaAsset[];
  location: GeoLocation;
  description: string;
  /** True when the reporter chose to stay anonymous. */
  anonymous: boolean;
  /** Reporter's user id, or null when `anonymous` is true. */
  reporterId: string | null;
  /** Volunteer who claimed this case, or null while unclaimed. */
  claimedBy: string | null;
  status: CaseStatus;
  /** Ordered history of transitions (oldest first). Always has ≥1 entry. */
  statusEvents: CaseStatusEvent[];
  /** "After" photo attached on resolve, or null until resolved with proof. */
  resolutionProofUri: string | null;
  /** True once the reporter has thanked the volunteer. Closes the kudos loop. */
  thanked: boolean;
  /** ISO timestamp of when the case was first reported. */
  createdAt: string;
};

/**
 * Light, honest impact numbers shown on the profile. No streaks, badges, or
 * gamification (prompt.md) — just a quiet tally of what a person has done.
 */
export type ImpactStats = {
  reportsMade: number;
  casesResolved: number;
  animalsHelped: number;
};

/**
 * A person on Mohalla. A single account can both report and volunteer via a
 * toggle (`isVolunteer`); `volunteerVerified` gates trust for claiming cases.
 */
export type User = {
  /** Human-readable id, e.g. "USR-0007". */
  id: string;
  name: string;
  phone: string;
  /** Whether the volunteer role is switched on for this account. */
  isVolunteer: boolean;
  /** Basic anti-fraud verification for volunteers (prompt.md). */
  volunteerVerified: boolean;
  impact: ImpactStats;
};

/** One comment on a feed post. */
export type FeedComment = {
  id: string;
  authorId: string;
  text: string;
  createdAt: string;
};

/**
 * A community feed post — an update or an awareness note, in the warm Mohalla
 * voice. Likes and comments drive the social loop.
 */
export type FeedPost = {
  id: string;
  authorId: string;
  text: string;
  /** Optional single attachment for the post. */
  media?: MediaAsset;
  /** User ids who liked the post. Length is the like count; membership drives
   *  the "you liked this" state without a separate lookup. */
  likes: string[];
  comments: FeedComment[];
  createdAt: string;
};
