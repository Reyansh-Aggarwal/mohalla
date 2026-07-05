import Svg, { Path, Circle } from "react-native-svg";

/**
 * Minimal rounded icon set for the tab bar and shell. 2px stroke, round joins.
 * Active state renders a soft fill behind the stroke (CLAUDE.md: "filled
 * variant only for active states"). Each icon takes a single color + active
 * flag so the tab bar can tint it marigold when selected, ink otherwise.
 */
export type IconProps = {
  color: string;
  active?: boolean;
  size?: number;
};

const STROKE = 2;

function fill(color: string, active: boolean): string {
  return active ? color : "none";
}

/** Map pin — the home / live map tab. */
export function MapPinIcon({
  color,
  active = false,
  size = 24,
}: IconProps): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 21c4.5-4.2 6.75-7.65 6.75-10.35A6.75 6.75 0 0 0 5.25 10.65C5.25 13.35 7.5 16.8 12 21Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        fill={active ? color : "none"}
        fillOpacity={active ? 0.16 : 0}
      />
      <Circle
        cx={12}
        cy={10.5}
        r={2.4}
        stroke={color}
        strokeWidth={STROKE}
        fill={fill(color, active)}
      />
    </Svg>
  );
}

/** Stacked list — the My reports tab. */
export function ReportsIcon({
  color,
  active = false,
  size = 24,
}: IconProps): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5.5 4.5h9l4 4V19a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 19V6a1.5 1.5 0 0 1 1.5-1.5Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        fill={active ? color : "none"}
        fillOpacity={active ? 0.16 : 0}
      />
      <Path
        d="M14 4.75V8.5h3.75M8 13h6M8 16.5h4"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Overlapping speech marks — the community Feed tab. */
export function FeedIcon({
  color,
  active = false,
  size = 24,
}: IconProps): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4.5 6.5A1.5 1.5 0 0 1 6 5h9a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 15 14H9l-3.5 3v-3H6a1.5 1.5 0 0 1-1.5-1.5v-6Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        fill={active ? color : "none"}
        fillOpacity={active ? 0.16 : 0}
      />
      <Path
        d="M8 8.75h5M8 11h3"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** Person — the Profile tab. */
export function ProfileIcon({
  color,
  active = false,
  size = 24,
}: IconProps): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle
        cx={12}
        cy={8}
        r={3.4}
        stroke={color}
        strokeWidth={STROKE}
        fill={active ? color : "none"}
        fillOpacity={active ? 0.16 : 0}
      />
      <Path
        d="M5.5 19.5c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        fill={active ? color : "none"}
        fillOpacity={active ? 0.16 : 0}
      />
    </Svg>
  );
}

/** Heart-hand — used on the Volunteer entry. */
export function VolunteerIcon({
  color,
  active = false,
  size = 24,
}: IconProps): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 20.5c-1-.75-6.75-4.5-6.75-9A3.75 3.75 0 0 1 12 8.25a3.75 3.75 0 0 1 6.75 3.25c0 4.5-5.75 8.25-6.75 9Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        fill={active ? color : "none"}
        fillOpacity={active ? 0.18 : 0}
      />
    </Svg>
  );
}
