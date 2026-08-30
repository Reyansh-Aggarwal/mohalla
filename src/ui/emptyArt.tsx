/**
 * Empty-state line art — three small illustrations that sit above the copy on
 * the app's three quiet "nothing here yet" surfaces (map, feed, my reports).
 *
 * Same drawing language as the icon set (src/ui/icons.tsx): a single viewBox,
 * 2px rounded strokes, round caps and joins, no fills except the tiniest
 * accents (a nose dot). Ink at reduced opacity so they read as calm decoration,
 * not UI — colour is spent elsewhere. Empty states are rest surfaces, so these
 * never animate.
 *
 * Each illustration is decorative, so it is hidden from screen readers (the
 * copy underneath carries the meaning): accessible={false} plus the platform
 * a11y-hiding flags, forwarded onto the root Svg.
 */

import Svg, { Path, Circle, Ellipse, Line } from "react-native-svg";
import { inkAlpha } from "./tokens";

const STROKE = 2;
/** Primary stroke — the illustration line. */
const LINE = inkAlpha.illustration;
/** The airiest accents: steam, a ground line. */
const FAINT = inkAlpha.illustrationFaint;

export type EmptyArtProps = {
  /** Rendered width in px; height follows each drawing's aspect ratio. */
  size?: number;
};

/** Shared props that hide the decoration from assistive tech. */
const decorative = {
  accessible: false,
  accessibilityElementsHidden: true,
  importantForAccessibility: "no-hide-descendants",
} as const;

/**
 * Map empty — a street dog curled up asleep, peaceful. "Nothing reported near
 * you right now. That's a good day." Nose to tail in one calm silhouette, a
 * folded ear, a closed eye, a tail tucked over the rump, resting on a faint
 * ground line.
 */
export function SleepingDogArt({ size = 88 }: EmptyArtProps): React.JSX.Element {
  const height = (size * 72) / 96;
  return (
    <Svg width={size} height={height} viewBox="0 0 96 72" fill="none" {...decorative}>
      {/* Ground the dog rests on. */}
      <Line
        x1={18}
        y1={61}
        x2={78}
        y2={61}
        stroke={FAINT}
        strokeWidth={STROKE}
        strokeLinecap="round"
      />
      {/* Curled body — nose, over the back, down the rump, along the belly. */}
      <Path
        d="M14 54C10 50 12 44 16 43 19 42 22 41 24 40 34 30 48 26 60 27 74 28 86 34 86 46 86 53 82 58 74 57 58 60 34 60 26 58 20 57 16 56 14 54Z"
        stroke={LINE}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
      {/* Tail tucked up over the rump. */}
      <Path
        d="M74 55C84 52 88 42 81 38 77 36 73 39 74 44"
        stroke={LINE}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Folded ear. */}
      <Path
        d="M25 40C22 33 29 30 32 36"
        stroke={LINE}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Closed, sleeping eye. */}
      <Path
        d="M18 47C20 49 23 49 25 47"
        stroke={LINE}
        strokeWidth={STROKE}
        strokeLinecap="round"
      />
      {/* Nose — the one tiny filled accent. */}
      <Circle cx={14} cy={52} r={1.5} fill={LINE} />
    </Svg>
  );
}

/**
 * Feed empty — a cutting-chai glass with a wisp of steam. "Neighbours haven't
 * said anything yet." A small tapered glass on a saucer, the tea's meniscus a
 * line near the rim, two steam curls rising fainter than the glass.
 */
export function ChaiGlassArt({ size = 88 }: EmptyArtProps): React.JSX.Element {
  const height = (size * 88) / 72;
  return (
    <Svg width={size} height={height} viewBox="0 0 72 88" fill="none" {...decorative}>
      {/* Steam — the airiest strokes. */}
      <Path
        d="M33 33C29 28 37 24 33 18 31 15 33 12 35 10"
        stroke={FAINT}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M45 33C42 29 48 25 44 20 42 17 44 15 45 13"
        stroke={FAINT}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Rim of the glass. */}
      <Path
        d="M22 41C22 37 58 37 58 41 58 45 22 45 22 41Z"
        stroke={LINE}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
      {/* Tapered glass body. */}
      <Path
        d="M22 41 27 76C27 79 30 80 33 80L47 80C50 80 53 79 53 76L58 41"
        stroke={LINE}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* The tea's surface. */}
      <Path
        d="M24 47C32 50 48 50 56 47"
        stroke={LINE}
        strokeWidth={STROKE}
        strokeLinecap="round"
      />
      {/* Saucer under the glass. */}
      <Ellipse
        cx={40}
        cy={84}
        rx={24}
        ry={3}
        stroke={LINE}
        strokeWidth={STROKE}
      />
    </Svg>
  );
}

/**
 * My reports empty — a clipboard with a paw print, no reports filed yet. A
 * rounded board with a clip at the top and a single paw (pad plus four toes)
 * centred where a report would go.
 */
export function ClipboardPawArt({ size = 88 }: EmptyArtProps): React.JSX.Element {
  const height = (size * 92) / 80;
  return (
    <Svg width={size} height={height} viewBox="0 0 80 92" fill="none" {...decorative}>
      {/* The board. */}
      <Path
        d="M24 16 56 16C60 16 62 18 62 22L62 78C62 82 60 84 56 84L24 84C20 84 18 82 18 78L18 22C18 18 20 16 24 16Z"
        stroke={LINE}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
      {/* Clip at the top. */}
      <Path
        d="M34 10 46 10C48 10 49 11 49 13L49 16 31 16 31 13C31 11 32 10 34 10Z"
        stroke={LINE}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
      {/* Paw pad. */}
      <Path
        d="M34 55C34 50 38 48 40 48 42 48 46 50 46 55 46 60 43 62 40 62 37 62 34 60 34 55Z"
        stroke={LINE}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
      {/* Four toe beans. */}
      <Ellipse cx={31} cy={46} rx={2.5} ry={3.2} stroke={LINE} strokeWidth={STROKE} />
      <Ellipse cx={37} cy={42} rx={2.6} ry={3.4} stroke={LINE} strokeWidth={STROKE} />
      <Ellipse cx={43} cy={42} rx={2.6} ry={3.4} stroke={LINE} strokeWidth={STROKE} />
      <Ellipse cx={49} cy={46} rx={2.5} ry={3.2} stroke={LINE} strokeWidth={STROKE} />
    </Svg>
  );
}
