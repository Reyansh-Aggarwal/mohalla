/**
 * CasePin — the branded, breathing map marker. The signature surface of
 * Mohalla lives in this file.
 *
 * Motion (named before built, per animation-vocabulary):
 *  - **Pulse** (live pins): a soft halo ring behind the head loops scale-up +
 *    fade-out — the "alive" breath (CLAUDE.md motion language). Resolved pins
 *    are quiet: no halo, static head. An active SOS pulses a shade faster and
 *    stronger — urgent, insistent.
 *  - **Pin drop** (the signature): when a case first appears (e.g. straight
 *    from the report flow via subscribeCases), the head drops in from above on
 *    the gentle token spring — a **scale-in** + **slide-in** — trailed by a
 *    single soft **ripple** that expands once and fades. "Your report is now
 *    real and visible."
 *  - **Reduced motion**: pulse stops (halo hidden), the drop becomes a plain
 *    **fade-in**, the ripple is suppressed. (CLAUDE.md + review-animations #8.)
 *
 * Reusability: the report-flow phase will pass `justDropped` to the pin of the
 * case it just created to trigger the drop+ripple. Nothing here depends on the
 * map screen; it only needs a `Case` and the flag.
 *
 * All motion animates transform + opacity only (GPU), no layout properties.
 */

import { useEffect } from "react";
import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import type { Case } from "@/data";
import { colors, motion } from "@/ui/tokens";
import { CategoryGlyph } from "./CategoryGlyph";
import { isLive, isUrgent, pinColor } from "./pinVisual";

/** Head diameters. SOS reads bigger — more presence on the map. */
const HEAD = 30;
const HEAD_SOS = 38;
/** The halo/ripple canvas is generous so the expanded ring isn't clipped. */
const CANVAS = HEAD_SOS * 3;

const easeOut = Easing.bezier(...motion.easeOut);

export type CasePinProps = {
  case: Case;
  /** True for exactly one render-life when this case has just appeared, to
   *  trigger the drop-in + single ripple. Defaults false (already settled). */
  justDropped?: boolean;
};

/**
 * The visual content of a Marker (the caller wraps it in <Marker>). Anchor the
 * marker at {x:0.5, y:1} so the point sits on the coordinate; this view centres
 * its head over the tip.
 */
export function CasePin({
  case: c,
  justDropped = false,
}: CasePinProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const urgent = isUrgent(c);
  const live = isLive(c);
  const color = pinColor(c);
  const size = urgent ? HEAD_SOS : HEAD;

  // ── Breathing pulse (loops on live pins) ────────────────────────────────
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (!live || reduceMotion) {
      pulse.value = 0;
      return;
    }
    // Slow, subtle; SOS a touch quicker to feel insistent. One direction
    // (expand + fade), looped — an ease-out expansion reads as a soft breath.
    const period = urgent ? 1500 : 2300;
    pulse.value = withRepeat(
      withTiming(1, { duration: period, easing: easeOut }),
      -1,
      false,
    );
    return () => {
      cancelAnimation(pulse);
    };
  }, [live, urgent, reduceMotion, pulse]);

  const haloStyle = useAnimatedStyle(() => {
    // scale 1 → ~2.2, opacity peak → 0. Peak opacity is low so it's a breath,
    // not a beacon; stronger for the urgent SOS.
    const peak = urgent ? 0.34 : 0.24;
    return {
      transform: [{ scale: 1 + pulse.value * 1.2 }],
      opacity: (1 - pulse.value) * peak,
    };
  });

  // ── Pin drop + single ripple (the signature) ────────────────────────────
  const drop = useSharedValue(justDropped ? 0 : 1); // 0 = above/small, 1 = home
  const dropOpacity = useSharedValue(justDropped ? 0 : 1);
  const ripple = useSharedValue(0);

  useEffect(() => {
    if (!justDropped) return;
    if (reduceMotion) {
      // Drop becomes a fade-in; no travel, no ripple.
      drop.value = 1;
      dropOpacity.value = withTiming(1, {
        duration: motion.duration.standard,
        easing: easeOut,
      });
      return;
    }
    // Head springs down into place (gentle, no wobble — token spring).
    dropOpacity.value = withTiming(1, {
      duration: motion.duration.micro,
      easing: easeOut,
    });
    drop.value = withSpring(1, motion.spring);
    // A single ripple, fired once the head is nearly home, then done forever.
    // It settles at 1 (fully expanded, opacity 0) and never repeats.
    ripple.value = withDelay(
      120,
      withTiming(1, {
        duration: motion.duration.signature,
        easing: easeOut,
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [justDropped]);

  const headStyle = useAnimatedStyle(() => ({
    opacity: dropOpacity.value,
    transform: [
      // Slide-in from above: -26 → 0 as drop goes 0 → 1.
      { translateY: (1 - drop.value) * -26 },
      // Scale-in: 0.6 → 1 (never from 0 — nothing appears from nothing).
      { scale: 0.6 + drop.value * 0.4 },
    ],
  }));

  const rippleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.2 + ripple.value * 2.4 }],
    opacity: (1 - ripple.value) * 0.5,
  }));

  const ring = Math.round(size * 0.5);

  return (
    <View
      style={{
        width: CANVAS,
        height: CANVAS,
        alignItems: "center",
        justifyContent: "center",
      }}
      pointerEvents="none"
    >
      {/* Breathing halo — under the head, live pins only. */}
      {live ? (
        <Animated.View
          style={[
            {
              position: "absolute",
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: color,
            },
            haloStyle,
          ]}
        />
      ) : null}

      {/* Single drop ripple — a hairline ring, expands once. */}
      <Animated.View
        style={[
          {
            position: "absolute",
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: 2,
            borderColor: color,
          },
          rippleStyle,
        ]}
      />

      {/* The head: coloured disc, whitewash ring, category glyph. */}
      <Animated.View style={headStyle}>
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            borderColor: colors.whitewash,
            borderWidth: 2.5,
            alignItems: "center",
            justifyContent: "center",
            // A soft drop shadow lifts the pin off the quiet map.
            shadowColor: colors.ink,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.22,
            shadowRadius: 4,
            elevation: 4,
          }}
        >
          <CategoryGlyph
            category={c.category}
            color={colors.whitewash}
            size={ring}
          />
        </View>
        {/* A small stem so the disc reads as a pin planted on the street. */}
        <Svg
          width={12}
          height={7}
          viewBox="0 0 12 7"
          style={{ marginTop: -1, alignSelf: "center" }}
        >
          <Circle cx={6} cy={1} r={3} fill={color} />
        </Svg>
      </Animated.View>
    </View>
  );
}
