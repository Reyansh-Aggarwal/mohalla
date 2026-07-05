/**
 * ProgressDots — a quiet orientation cue for the onboarding steps.
 *
 * A row of small dots, one per step; the active dot widens into a marigold
 * pill, the rest stay as faint ink dots. The active pill's width + colour
 * animate on step change (transform-safe: we cross-fade a marigold overlay and
 * animate the pill's flex via layout — kept subtle, standard duration).
 *
 * Motion (named — animation-vocabulary): a small **continuity transition** — the
 * same active marker travels across the dots so you never lose your place.
 * Reduced motion snaps (Reanimated layout animators honour the OS setting).
 */

import { View } from "react-native";
import Animated, {
  LinearTransition,
  useReducedMotion,
} from "react-native-reanimated";

import { colors, inkAlpha, motion } from "@/ui/tokens";

export type ProgressDotsProps = {
  /** Total steps. */
  total: number;
  /** 0-based index of the active step. */
  index: number;
};

export function ProgressDots({ total, index }: ProgressDotsProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const layout = reduceMotion
    ? undefined
    : LinearTransition.duration(motion.duration.standard);

  return (
    <View
      className="flex-row items-center"
      style={{ gap: 6 }}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 1, max: total, now: index + 1 }}
    >
      {Array.from({ length: total }).map((_, i) => {
        const active = i === index;
        return (
          <Animated.View
            key={i}
            layout={layout}
            style={{
              height: 6,
              width: active ? 22 : 6,
              borderRadius: 3,
              backgroundColor: active ? colors.marigold : inkAlpha.border,
            }}
          />
        );
      })}
    </View>
  );
}
