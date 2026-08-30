/**
 * Floating tab-dock metrics — the single source of truth for the detached,
 * pill-shaped dock's geometry (app/(tabs)/_layout.tsx → FloatingTabDock).
 *
 * The dock floats above the bottom safe-area inset, so screens beneath run
 * edge-to-edge *under* it. Any surface that would otherwise be hidden behind the
 * dock — scroll content, floating actions, the compose pill, map overlays —
 * must reserve `dockClearance(insets.bottom)` at the bottom. No screen hardcodes
 * these numbers; they all read from here.
 */

/** The pill's own height (icon + label + travelling dot, with padding). */
export const DOCK_HEIGHT = 66;

/** Left/right margin between the pill and the screen edges. */
export const DOCK_HORIZONTAL_MARGIN = 16;

/** Gap between the bottom of the pill and the safe-area inset — the "float". */
export const DOCK_BOTTOM_GAP = 12;

/**
 * Vertical space a screen must keep clear at the bottom so content and floating
 * layers sit above the dock: safe-area inset + the float gap + the pill height.
 */
export function dockClearance(bottomInset: number): number {
  return bottomInset + DOCK_BOTTOM_GAP + DOCK_HEIGHT;
}
