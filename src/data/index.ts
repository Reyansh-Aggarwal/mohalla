/**
 * Public data-layer surface. Screens import from `@/data` — types, the
 * repository interface, and the provider/hook. The concrete MockRepository is
 * intentionally NOT re-exported here so screens can't reach for it directly
 * (CLAUDE.md: UI touches only the Repository interface).
 */

export type {
  Case,
  CaseStatus,
  CaseStatusEvent,
  Category,
  FeedComment,
  FeedPost,
  GeoLocation,
  ImpactStats,
  MediaAsset,
  User,
} from "./types";

export type {
  CaseQuery,
  Listener,
  NewCaseInput,
  Repository,
  Unsubscribe,
  UserUpdate,
} from "./repository";

export { RepositoryProvider, useRepository } from "./RepositoryProvider";
export type { RepositoryProviderProps } from "./RepositoryProvider";

export { distanceMeters, isWithin } from "./geo";
