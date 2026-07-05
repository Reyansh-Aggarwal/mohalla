/**
 * Feed action glyphs — heart, comment, share. Rounded, 2px stroke, matching the
 * app's shell icon set (src/ui/icons). The heart takes a `filled` flag so the
 * liked state renders a solid indigo heart (community identity, per CLAUDE.md —
 * the like is social warmth, NOT a status, so never marigold / status colours).
 */

import Svg, { Path } from "react-native-svg";

const STROKE = 2;

export type GlyphProps = {
  color: string;
  size?: number;
};

/** Heart — the like action. `filled` renders a solid heart for the liked state. */
export function HeartGlyph({
  color,
  filled = false,
  size = 20,
}: GlyphProps & { filled?: boolean }): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 20.5c-1-.75-6.75-4.5-6.75-9A3.75 3.75 0 0 1 12 8.25a3.75 3.75 0 0 1 6.75 3.25c0 4.5-5.75 8.25-6.75 9Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        fill={filled ? color : "none"}
      />
    </Svg>
  );
}

/** Speech bubble — the comment action. */
export function CommentGlyph({ color, size = 20 }: GlyphProps): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4.5 6.5A1.5 1.5 0 0 1 6 5h12a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 18 15H9.5L6 18v-3A1.5 1.5 0 0 1 4.5 13.5v-7Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Share arrow — the share action (RN Share.share). */
export function ShareGlyph({ color, size = 20 }: GlyphProps): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 4v11M12 4 8.5 7.5M12 4l3.5 3.5"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M7 11H5.5A1.5 1.5 0 0 0 4 12.5v6A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 18.5 11H17"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
