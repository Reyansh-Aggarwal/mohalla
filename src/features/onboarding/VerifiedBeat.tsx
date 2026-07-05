/**
 * VerifiedBeat — the small confirmation moment after a mock OTP verifies.
 *
 * Not the full report/resolve bloom (that boldness is spent on the signature).
 * This is a quiet **scale-in** check: an indigo disc scales 0.6 → 1 on the token
 * spring (never from 0 — nothing appears from nothing) with a fade, then a short
 * line. It holds briefly, then `onDone` advances the flow.
 *
 * Indigo, not marigold: verification is identity/trust (CLAUDE.md — indigo is
 * volunteer identity + links), and the marigold budget on this step was the
 * "Verify" CTA that led here.
 *
 * Reduced motion: a calm fade, no scale, no spring. Transform + opacity only.
 */

import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { Text } from "@/ui";
import { colors, fonts, motion } from "@/ui/tokens";
import { strings } from "@/lib/strings";

const easeOut = Easing.bezier(...motion.easeOut);
/** How long the beat holds before advancing. */
const HOLD_MS = 900;

export type VerifiedBeatProps = {
  /** Fired once the beat has landed — the flow advances to the next step. */
  onDone: () => void;
};

export function VerifiedBeat({ onDone }: VerifiedBeatProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();

  const mark = useSharedValue(reduceMotion ? 1 : 0.6);
  const markOpacity = useSharedValue(0);
  const bodyOpacity = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      markOpacity.value = withTiming(1, { duration: motion.duration.standard });
      bodyOpacity.value = withDelay(120, withTiming(1, { duration: motion.duration.standard }));
    } else {
      markOpacity.value = withTiming(1, { duration: motion.duration.micro, easing: easeOut });
      mark.value = withDelay(40, withSpring(1, motion.spring));
      bodyOpacity.value = withDelay(
        motion.duration.standard,
        withTiming(1, { duration: motion.duration.standard, easing: easeOut }),
      );
    }
    const handoff = setTimeout(onDone, HOLD_MS);
    return () => clearTimeout(handoff);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const markStyle = useAnimatedStyle(() => ({
    opacity: markOpacity.value,
    transform: [{ scale: mark.value }],
  }));
  const bodyStyle = useAnimatedStyle(() => ({
    opacity: bodyOpacity.value,
    transform: [{ translateY: (1 - bodyOpacity.value) * 6 }],
  }));

  return (
    <View className="flex-1 items-center justify-center px-8">
      <Animated.View
        style={[
          {
            width: 76,
            height: 76,
            borderRadius: 38,
            backgroundColor: colors.indigo,
            alignItems: "center",
            justifyContent: "center",
          },
          markStyle,
        ]}
      >
        <Svg width={34} height={34} viewBox="0 0 24 24" fill="none">
          <Path
            d="M6 12.5 10.5 17 18 8"
            stroke={colors.whitewash}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Animated.View>

      <Animated.View style={[{ alignItems: "center", marginTop: 20 }, bodyStyle]}>
        <Text variant="title" tone="ink" className="text-center">
          {strings.onboarding.otp.verified}
        </Text>
      </Animated.View>
    </View>
  );
}
