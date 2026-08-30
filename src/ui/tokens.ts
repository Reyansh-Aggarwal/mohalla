/**
 * Mohalla design tokens — the typed mirror of CLAUDE.md's branding system and
 * global.css. Use className (NativeWind) for styling wherever possible; import
 * these only where a raw value is required in JS (native tab-bar tint,
 * StatusBar, Reanimated interpolations, shadow colors).
 *
 * This file and global.css must stay in sync. CLAUDE.md is the source of truth.
 */

export const colors = {
  whitewash: "#FBF9F4",
  ink: "#1F2437",
  marigold: "#F0A028",
  indigo: "#34518F",
  neem: "#3E8E5A",
  sos: "#D93B3B",
} as const;

export type ColorToken = keyof typeof colors;

/** Soft ink opacities for hairlines, secondary text, and quiet fills. */
export const inkAlpha = {
  /** Hairline borders on cards. */
  border: "rgba(31,36,55,0.08)",
  /** Secondary text. */
  secondary: "rgba(31,36,55,0.60)",
  /** Caption / tertiary text. */
  muted: "rgba(31,36,55,0.45)",
  /** Pressed-state veil. */
  press: "rgba(31,36,55,0.06)",
  /** Line-art strokes for empty-state illustrations — quiet, decorative. */
  illustration: "rgba(31,36,55,0.42)",
  /** The faintest illustration accents (steam wisps, ground line). */
  illustrationFaint: "rgba(31,36,55,0.30)",
} as const;

/**
 * Soft whitewash opacities — the mirror of `inkAlpha` for content sitting on a
 * dark surface (the indigo welcome "door"). whitewash is rgb(251,249,244).
 */
export const whitewashAlpha = {
  /** Quiet inactive markers on indigo (progress dots). */
  faint: "rgba(251,249,244,0.32)",
  /** A barely-there hairline ornament on indigo (door-frame arch). */
  hairline: "rgba(251,249,244,0.14)",
} as const;

/** Font family names as registered with expo-font in fonts.ts. */
export const fonts = {
  display: "BricolageGrotesque",
  displayMedium: "BricolageGrotesque_Medium",
  body: "InstrumentSans",
  bodyMedium: "InstrumentSans_Medium",
  bodySemibold: "InstrumentSans_Semibold",
  bodyBold: "InstrumentSans_Bold",
  mono: "IBMPlexMono",
  monoMedium: "IBMPlexMono_Medium",
} as const;

/** Type scale in px (CLAUDE.md). */
export const type = {
  display: 32,
  title: 24,
  section: 18,
  body: 16,
  secondary: 14,
  caption: 12,
} as const;

/** Corner radii. */
export const radius = {
  card: 16,
  input: 12,
  pill: 9999,
} as const;

/** 4pt spacing scale. */
export const space = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  6: 24,
  8: 32,
} as const;

/**
 * Motion language (CLAUDE.md). Durations in ms; easing as cubic-bezier tuples
 * for Reanimated's Easing.bezier. Entrances ease-out, moves ease-in-out,
 * the signature uses a gentle spring (no wobble).
 */
export const motion = {
  duration: {
    micro: 150,
    standard: 250,
    signature: 400,
  },
  /** Strong ease-out for entrances (emil-design-eng: built-ins are too weak). */
  easeOut: [0.23, 1, 0.32, 1] as const,
  /** Strong ease-in-out for on-screen movement. */
  easeInOut: [0.77, 0, 0.175, 1] as const,
  /** Gentle spring for the signature "pin drop" — subtle, no visible wobble. */
  spring: { mass: 1, damping: 18, stiffness: 180 } as const,
} as const;

/** Soft single shadow for the floating layer (bottom sheet, SOS button). */
export const elevation = {
  float: {
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
} as const;
