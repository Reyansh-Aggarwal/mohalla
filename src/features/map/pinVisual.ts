/**
 * Maps a domain `Case` to its visual language on the map.
 *
 * Two things get resolved here so the pin, the callout and the filters all
 * agree:
 *  - the **display status** — the `StatusBadge` tone. A case's domain status is
 *    reported | acknowledged | resolved (types.ts), but `sos` is a separate
 *    urgency flag. On the map an *unresolved* SOS reads as "sos" (urgent red);
 *    once resolved it rejoins the calm neem state. This mirrors DECISIONS.md:
 *    screens map `Case.sos` + `Case.status` → the badge tone.
 *  - the **pin colour** — the branded status colour that the pin head carries.
 *
 * Colours are the raw token hexes (markers are drawn with SVG fills, not
 * NativeWind classes, so they need the values here).
 */

import type { Case } from "@/data";
import { colors } from "@/ui/tokens";
import type { CaseStatus as BadgeStatus } from "@/ui";

/** The badge/pin tone a case shows on the map. */
export function displayStatus(c: Pick<Case, "status" | "sos">): BadgeStatus {
  if (c.sos && c.status !== "resolved") return "sos";
  return c.status;
}

/** The pin head colour for a display status. */
const PIN_COLOR: Record<BadgeStatus, string> = {
  reported: colors.marigold,
  acknowledged: colors.indigo,
  resolved: colors.neem,
  sos: colors.sos,
};

export function pinColor(c: Pick<Case, "status" | "sos">): string {
  return PIN_COLOR[displayStatus(c)];
}

/**
 * A live case is one that hasn't been resolved — it still needs someone. Live
 * pins breathe (the "alive" pulse); resolved pins are quiet and static.
 */
export function isLive(c: Pick<Case, "status">): boolean {
  return c.status !== "resolved";
}

/** True when this case is an active emergency — bigger, red, more insistent. */
export function isUrgent(c: Pick<Case, "status" | "sos">): boolean {
  return c.sos && c.status !== "resolved";
}
