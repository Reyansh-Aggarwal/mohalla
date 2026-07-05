import { Text as RNText, type TextProps as RNTextProps } from "react-native";
import { fonts, type as typeScale } from "./tokens";

/**
 * Type roles from CLAUDE.md's scale. Each role fixes a face, size, weight, and
 * line height so screens never hand-tune typography.
 *
 * - display  32 / Bricolage Grotesque Bold      — headlines, big numbers
 * - title    24 / Bricolage Grotesque Medium    — screen + section headlines
 * - section  18 / Instrument Sans Semibold      — grouping headers
 * - body     16 / Instrument Sans Regular       — default UI text
 * - secondary14 / Instrument Sans Regular        — supporting text
 * - caption  12 / Instrument Sans Medium        — labels, meta
 * - mono     14 / IBM Plex Mono                  — case IDs, coords, distances
 */
export type TextRole =
  | "display"
  | "title"
  | "section"
  | "body"
  | "secondary"
  | "caption"
  | "mono";

/** Semantic color intents mapped to palette tokens. */
export type TextTone =
  | "ink"
  | "secondary"
  | "muted"
  | "marigold"
  | "indigo"
  | "neem"
  | "sos"
  | "onColor";

type RoleSpec = {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
};

const ROLE: Record<TextRole, RoleSpec> = {
  display: {
    fontFamily: fonts.display,
    fontSize: typeScale.display,
    lineHeight: Math.round(typeScale.display * 1.1),
  },
  title: {
    fontFamily: fonts.displayMedium,
    fontSize: typeScale.title,
    lineHeight: Math.round(typeScale.title * 1.15),
  },
  section: {
    fontFamily: fonts.bodySemibold,
    fontSize: typeScale.section,
    lineHeight: Math.round(typeScale.section * 1.3),
  },
  body: {
    fontFamily: fonts.body,
    fontSize: typeScale.body,
    lineHeight: Math.round(typeScale.body * 1.4),
  },
  secondary: {
    fontFamily: fonts.body,
    fontSize: typeScale.secondary,
    lineHeight: Math.round(typeScale.secondary * 1.4),
  },
  caption: {
    fontFamily: fonts.bodyMedium,
    fontSize: typeScale.caption,
    lineHeight: Math.round(typeScale.caption * 1.35),
  },
  mono: {
    fontFamily: fonts.mono,
    fontSize: typeScale.secondary,
    lineHeight: Math.round(typeScale.secondary * 1.4),
  },
};

/** NativeWind text-color class per tone. */
const TONE_CLASS: Record<TextTone, string> = {
  ink: "text-ink",
  secondary: "text-ink/60",
  muted: "text-ink/45",
  marigold: "text-marigold",
  indigo: "text-indigo",
  neem: "text-neem",
  sos: "text-sos",
  onColor: "text-whitewash",
};

export type TextProps = RNTextProps & {
  /** Type-scale role (named `variant` to avoid colliding with RN's
   *  accessibility `role` prop). */
  variant?: TextRole;
  tone?: TextTone;
  /** Optional extra NativeWind classes (e.g. text-center, tracking). */
  className?: string;
};

/**
 * The single text primitive. Every string in the app renders through this so
 * face, size, and color stay consistent with the branding system.
 */
export function Text({
  variant = "body",
  tone = "ink",
  className,
  style,
  ...rest
}: TextProps): React.JSX.Element {
  const spec = ROLE[variant];
  const toneClass = TONE_CLASS[tone];
  return (
    <RNText
      className={className ? `${toneClass} ${className}` : toneClass}
      style={[spec, style]}
      {...rest}
    />
  );
}
