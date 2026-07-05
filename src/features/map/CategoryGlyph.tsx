/**
 * Tiny category glyphs drawn inside a pin head (and reused on the callout).
 * 2px stroke, round joins — the same drawing language as the tab-bar icon set
 * (src/ui/icons.tsx), but these live in the map feature because they encode the
 * report *category*, a domain concept, not app navigation.
 *
 * They render as a single-colour stroke so they sit legibly on a coloured pin
 * head (white glyph) or on a whitewash callout (ink glyph).
 */

import Svg, { Path, Circle } from "react-native-svg";
import type { Category } from "@/data";

export type CategoryGlyphProps = {
  category: Category;
  color: string;
  size?: number;
};

const STROKE = 2;

export function CategoryGlyph({
  category,
  color,
  size = 14,
}: CategoryGlyphProps): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {GLYPH[category](color)}
    </Svg>
  );
}

const GLYPH: Record<Category, (color: string) => React.JSX.Element> = {
  // Injured — a plus/cross (care), rounded.
  injured: (color) => (
    <Path
      d="M12 6.5v11M6.5 12h11"
      stroke={color}
      strokeWidth={STROKE + 0.4}
      strokeLinecap="round"
    />
  ),
  // Abuse — a raised open hand (stop / protect).
  abuse: (color) => (
    <Path
      d="M8 13.5V7.75a1.25 1.25 0 0 1 2.5 0M10.5 12V6.5a1.25 1.25 0 0 1 2.5 0V12m0-1.5a1.25 1.25 0 0 1 2.5 0v4.25c0 2.35-1.8 4.25-4.25 4.25S7 19.35 7 17l-1.4-2.2a1.2 1.2 0 0 1 1.9-1.45L8 13.9"
      stroke={color}
      strokeWidth={STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  // Stray hazard — a warning triangle with a bang.
  stray_hazard: (color) => (
    <>
      <Path
        d="M12 5.5 5 18h14L12 5.5Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
      <Path
        d="M12 10.5v3.25"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
      />
      <Circle cx={12} cy={15.75} r={0.9} fill={color} />
    </>
  ),
  // Passed away — a gentle leaf (respect / return), not a clinical symbol.
  dead: (color) => (
    <Path
      d="M17 6c-5.5 0-9 3-9 7.5 0 1.4.4 2.7 1.1 3.7C10.5 13 13.5 10.5 16 9.5c-2.5 1.8-4.7 4.4-5.6 8M8.5 17.5 7 19"
      stroke={color}
      strokeWidth={STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
};
