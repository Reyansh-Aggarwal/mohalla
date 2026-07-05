/**
 * Public surface of the profile feature. The `app/(tabs)/profile` screen
 * composes these; UI touches data only through the hook (which uses the
 * repository), never the mock.
 */

export { useProfile } from "./useProfile";
export type { ProfileState } from "./useProfile";

export { ImpactStat } from "./ImpactStat";
export type { ImpactStatProps } from "./ImpactStat";

export { EditNameSheet } from "./EditNameSheet";
export type { EditNameSheetProps } from "./EditNameSheet";
