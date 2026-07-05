/**
 * Filter chips floating over the map — category and status, AND-combined.
 * Quiet by brief: chips are the app's neutral `Chip` primitive (ink fill when
 * selected), so the *map pins* keep all the colour. Status chips carry a small
 * status-coloured dot as a legibility cue, not a fill — colour still only means
 * "this is that status".
 *
 * State is lifted to the screen (controlled). A single "All" chip clears the
 * whole filter. Selecting a second status/category replaces the first within
 * its group (one status + one kind at a time), which reads simplest on a map.
 */

import { ScrollView, View } from "react-native";

import { Chip } from "@/ui";
import { colors } from "@/ui/tokens";
import type { Category, CaseStatus } from "@/data";
import { strings } from "@/lib/strings";

/** The status a filter can select. `sos` filters to active emergencies. */
export type StatusFilter = CaseStatus | "sos";

export type MapFilters = {
  status: StatusFilter | null;
  category: Category | null;
};

export const NO_FILTERS: MapFilters = { status: null, category: null };

const STATUS_ORDER: StatusFilter[] = [
  "sos",
  "reported",
  "acknowledged",
  "resolved",
];
const STATUS_COLOR: Record<StatusFilter, string> = {
  sos: colors.sos,
  reported: colors.marigold,
  acknowledged: colors.indigo,
  resolved: colors.neem,
};
const STATUS_LABEL: Record<StatusFilter, string> = {
  sos: strings.status.sos,
  reported: strings.status.reported,
  acknowledged: strings.status.acknowledged,
  resolved: strings.status.resolved,
};

const CATEGORY_ORDER: Category[] = [
  "injured",
  "abuse",
  "stray_hazard",
  "dead",
];

function Dot({ color }: { color: string }): React.JSX.Element {
  return (
    <View
      style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }}
    />
  );
}

export type FilterBarProps = {
  filters: MapFilters;
  onChange: (next: MapFilters) => void;
};

export function FilterBar({
  filters,
  onChange,
}: FilterBarProps): React.JSX.Element {
  const anyActive = filters.status !== null || filters.category !== null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: 16,
        gap: 8,
        alignItems: "center",
      }}
      accessibilityRole="tablist"
    >
      <Chip
        label={strings.map.filterAll}
        selected={!anyActive}
        onPress={() => onChange(NO_FILTERS)}
      />

      {/* Hairline divider so the two groups read as distinct without a label. */}
      <View
        style={{
          width: 1,
          height: 18,
          backgroundColor: colors.ink,
          opacity: 0.1,
        }}
      />

      {STATUS_ORDER.map((s) => (
        <Chip
          key={s}
          label={STATUS_LABEL[s]}
          selected={filters.status === s}
          icon={<Dot color={STATUS_COLOR[s]} />}
          onPress={() =>
            onChange({
              ...filters,
              status: filters.status === s ? null : s,
            })
          }
        />
      ))}

      <View
        style={{
          width: 1,
          height: 18,
          backgroundColor: colors.ink,
          opacity: 0.1,
        }}
      />

      {CATEGORY_ORDER.map((cat) => (
        <Chip
          key={cat}
          label={strings.category[cat].label}
          selected={filters.category === cat}
          onPress={() =>
            onChange({
              ...filters,
              category: filters.category === cat ? null : cat,
            })
          }
        />
      ))}
    </ScrollView>
  );
}

/** Apply the AND-combined filters to a case list. `sos` status → active
 *  emergencies (sos flag, not yet resolved). Kept here so the screen and any
 *  future dashboard filter identically. */
export function matchesFilters(
  c: { status: CaseStatus; sos: boolean; category: Category },
  f: MapFilters,
): boolean {
  if (f.category !== null && c.category !== f.category) return false;
  if (f.status === null) return true;
  if (f.status === "sos") return c.sos && c.status !== "resolved";
  return c.status === f.status;
}
