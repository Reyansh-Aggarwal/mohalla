import { View } from "react-native";
import { Text } from "./Text";
import { colors, radius } from "./tokens";
import { strings } from "@/lib/strings";

/**
 * The four case states. Colors map exactly to CLAUDE.md:
 * reported=marigold, acknowledged=indigo, resolved=neem, sos=sos.
 * These colors appear only as status — never decoratively.
 */
export type CaseStatus = "reported" | "acknowledged" | "resolved" | "sos";

type BadgeSpec = {
  label: string;
  dot: string;
  /** Tonal (soft) background + colored text for the three normal states;
   *  sos is a solid fill because it must read as urgent. */
  solid: boolean;
};

const SPEC: Record<CaseStatus, BadgeSpec> = {
  reported: { label: strings.status.reported, dot: colors.marigold, solid: false },
  acknowledged: {
    label: strings.status.acknowledged,
    dot: colors.indigo,
    solid: false,
  },
  resolved: { label: strings.status.resolved, dot: colors.neem, solid: false },
  sos: { label: strings.status.sos, dot: colors.whitewash, solid: true },
};

const SURFACE: Record<CaseStatus, string> = {
  reported: "bg-marigold/12",
  acknowledged: "bg-indigo/12",
  resolved: "bg-neem/12",
  sos: "bg-sos",
};

const TEXT_TONE: Record<
  CaseStatus,
  "marigold" | "indigo" | "neem" | "onColor"
> = {
  reported: "marigold",
  acknowledged: "indigo",
  resolved: "neem",
  sos: "onColor",
};

export type StatusBadgeProps = {
  status: CaseStatus;
  className?: string;
};

export function StatusBadge({
  status,
  className,
}: StatusBadgeProps): React.JSX.Element {
  const spec = SPEC[status];
  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={spec.label}
      style={{ borderRadius: radius.pill }}
      className={[
        "flex-row items-center self-start px-2.5 py-1",
        SURFACE[status],
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <View
        style={{ backgroundColor: spec.dot }}
        className="w-1.5 h-1.5 rounded-full mr-1.5"
      />
      <Text variant="caption" tone={TEXT_TONE[status]}>
        {spec.label}
      </Text>
    </View>
  );
}
