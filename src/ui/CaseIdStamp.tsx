import { View, type StyleProp, type ViewStyle } from "react-native";

import { Text } from "./Text";
import { fonts, type as typeScale } from "./tokens";

/**
 * CaseIdStamp — a case id (e.g. "MOH-0042") rendered as a small civic artifact:
 * a rubber-stamp / postmark chip. IBM Plex Mono, quiet ink, inside a dashed
 * hairline chip with a slight tilt so it reads hand-stamped, not typeset.
 *
 * Restraint: this is an *artifact moment*, used only where the id is the object
 * being handed over (report confirmation, case detail hero) — never in list
 * rows, where a repeated stamp becomes wallpaper. No marigold, no shadow; the
 * only flourish is the rotation (transform only).
 *
 * Accessibility: the chip announces the id as a single node, so screen readers
 * read "MOH-0042" cleanly regardless of any per-character reveal inside.
 */

export type CaseIdStampSize = "sm" | "md";

export type CaseIdStampProps = {
  /** The case id, e.g. "MOH-0042". Announced as-is to screen readers. */
  caseId: string;
  /** Text size: sm = caption (12), md = secondary (14, default). */
  size?: CaseIdStampSize;
  /**
   * Optional custom content in place of the id text — e.g. a typewriter reveal
   * on the confirmation. When omitted, the chip renders `caseId` in mono.
   */
  children?: React.ReactNode;
  /** Extra chip styling (kept to layout — colors/shape are fixed). */
  style?: StyleProp<ViewStyle>;
};

/** Dashed hairline: ink at ~30% (within the 25–35% stamp range). */
const STAMP_BORDER = "rgba(31,36,55,0.30)";

export function CaseIdStamp({
  caseId,
  size = "md",
  children,
  style,
}: CaseIdStampProps): React.JSX.Element {
  const fontSize = size === "sm" ? typeScale.caption : typeScale.secondary;

  return (
    <View
      accessible
      accessibilityLabel={caseId}
      style={[
        {
          borderWidth: 1,
          borderColor: STAMP_BORDER,
          borderStyle: "dashed",
          borderRadius: 7,
          paddingHorizontal: 7,
          paddingVertical: 3,
          // The only flourish — a hair off-axis so it reads hand-stamped.
          transform: [{ rotate: "-2deg" }],
        },
        style,
      ]}
    >
      {children ?? (
        <Text
          variant="mono"
          tone="secondary"
          style={{ fontFamily: fonts.monoMedium, fontSize }}
        >
          {caseId}
        </Text>
      )}
    </View>
  );
}
