/**
 * The report flow's compact header: a close (X) affordance, the step name, and
 * a mono "Step n of N" counter with a thin progress rail beneath. The rail is
 * the only motion here — its fill width eases as the step changes, a quiet
 * orientation cue (not a celebration; that's saved for the confirmation).
 *
 * The rail animates `scaleX` (transform, GPU) rather than `width` (layout), per
 * the performance rule. Reduced motion snaps it.
 */

import { Pressable, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useEffect } from "react";
import Svg, { Path } from "react-native-svg";

import { Text } from "@/ui";
import { colors, inkAlpha, motion } from "@/ui/tokens";
import { strings } from "@/lib/strings";

const easeInOut = Easing.bezier(...motion.easeInOut);

export type StepHeaderProps = {
  /** 1-based index of the current step. */
  index: number;
  total: number;
  label: string;
  /** Show a back affordance (hidden on the first step). */
  canGoBack: boolean;
  onBack: () => void;
  onClose: () => void;
};

export function StepHeader({
  index,
  total,
  label,
  canGoBack,
  onBack,
  onClose,
}: StepHeaderProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(index / total);

  useEffect(() => {
    const target = index / total;
    progress.value = reduceMotion
      ? target
      : withTiming(target, {
          duration: motion.duration.standard,
          easing: easeInOut,
        });
  }, [index, total, reduceMotion, progress]);

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: progress.value }],
  }));

  return (
    <View className="px-5 pt-2">
      <View className="flex-row items-center justify-between h-11">
        {/* Back — quiet, only after the first step. */}
        <View style={{ width: 64 }}>
          {canGoBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.report.back}
              onPress={onBack}
              hitSlop={10}
              className="flex-row items-center h-11"
            >
              <Chevron />
              <Text variant="caption" tone="secondary" className="ml-1">
                {strings.report.back}
              </Text>
            </Pressable>
          ) : null}
        </View>

        <Text variant="caption" tone="secondary">
          {label}
        </Text>

        {/* Close — trailing, so it never blurs with the primary action below. */}
        <View style={{ width: 64, alignItems: "flex-end" }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.report.close}
            onPress={onClose}
            hitSlop={10}
            className="h-11 w-11 items-center justify-center"
          >
            <CloseMark />
          </Pressable>
        </View>
      </View>

      {/* Step counter + progress rail. */}
      <View className="mt-1">
        <Text variant="mono" tone="muted">
          {strings.report.stepOf(index, total)}
        </Text>
        <View
          className="mt-2 h-1 rounded-full overflow-hidden"
          style={{ backgroundColor: inkAlpha.press }}
        >
          <Animated.View
            style={[
              {
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.marigold,
                width: "100%",
                // Grow the fill from the left edge, not the centre.
                transformOrigin: "left",
              },
              fillStyle,
            ]}
          />
        </View>
      </View>
    </View>
  );
}

function Chevron(): React.JSX.Element {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M14.5 6 8.5 12l6 6"
        stroke={colors.ink}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.6}
      />
    </Svg>
  );
}

function CloseMark(): React.JSX.Element {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5"
        stroke={colors.ink}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}
