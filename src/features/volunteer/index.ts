/**
 * Public surface of the volunteer feature (Phase 6). The dashboard screen
 * (app/volunteer.tsx) composes from here; case detail reuses the ManageCaseSheet
 * for the assigned volunteer's actions.
 */

export { useVolunteerDashboard } from "./useVolunteerDashboard";
export type { VolunteerDashboardState, NearbyCase } from "./useVolunteerDashboard";

export { SegmentedToggle } from "./SegmentedToggle";
export type { SegmentedToggleProps } from "./SegmentedToggle";

export { VolunteerInvite } from "./VolunteerInvite";
export type { VolunteerInviteProps } from "./VolunteerInvite";

export { NearbyCaseCard } from "./NearbyCaseCard";
export type { NearbyCaseCardProps } from "./NearbyCaseCard";

export { MineCaseCard } from "./MineCaseCard";
export type { MineCaseCardProps } from "./MineCaseCard";

export { ManageCaseSheet } from "./ManageCaseSheet";
export type { ManageCaseSheetProps } from "./ManageCaseSheet";

export { formatDistance } from "./formatDistance";
