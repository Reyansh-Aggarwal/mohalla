/**
 * The two floating actions on the map, on the elevation.float layer.
 *
 *  - **Report** — the screen's ONE marigold primary action (CLAUDE.md:
 *    marigold is spent, not sprayed). A full-width pill above the tab bar.
 *  - **SOS** — a compact sos-red pill, deliberately *not* the primary shape, so
 *    the two never read as the same button. Sits to the trailing side.
 *
 * Both use the same **press feedback** as the Button primitive: a subtle
 * scale-to-0.97 on press-in (100–160ms ease-out), reduced-motion aware. That's
 * the only motion here — these are tapped often, so nothing showy (Emil:
 * frequency-appropriate).
 *
 * Routing is passed in so this stays a dumb, reusable cluster.
 */

import { useCallback } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { Text } from "@/ui";
import { colors, elevation, fonts, motion, radius } from "@/ui/tokens";
import { strings } from "@/lib/strings";

const easeOut = Easing.bezier(...motion.easeOut);

/** A pill that scales slightly on press — the shared press-feedback wrapper. */
function PressPill({
  onPress,
  accessibilityLabel,
  children,
  style,
  className,
}: {
  onPress: () => void;
  accessibilityLabel: string;
  children: React.ReactNode;
  style?: object;
  className?: string;
}): React.JSX.Element {
  const scale = useSharedValue(1);
  const reduceMotion = useReducedMotion();

  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const onPressIn = useCallback(() => {
    scale.value = reduceMotion
      ? 1
      : withTiming(0.97, { duration: motion.duration.micro, easing: easeOut });
  }, [reduceMotion, scale]);
  const onPressOut = useCallback(() => {
    scale.value = withTiming(1, {
      duration: motion.duration.micro,
      easing: easeOut,
    });
  }, [scale]);

  return (
    <Animated.View style={animated}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[{ borderRadius: radius.pill }, elevation.float, style]}
        className={className}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

export type FloatingActionsProps = {
  onReport: () => void;
  onSos: () => void;
  /** Bottom inset (tab bar height + safe area) so the cluster floats clear. */
  bottomOffset: number;
};

export function FloatingActions({
  onReport,
  onSos,
  bottomOffset,
}: FloatingActionsProps): React.JSX.Element {
  return (
    <View
      style={{ position: "absolute", left: 16, right: 16, bottom: bottomOffset }}
      className="flex-row items-center"
      pointerEvents="box-none"
    >
      {/* Report — the one marigold action, takes the room. */}
      <View className="flex-1">
        <PressPill
          onPress={onReport}
          accessibilityLabel={strings.map.report}
          style={{ backgroundColor: colors.marigold }}
          className="h-14 flex-row items-center justify-center px-6"
        >
          <PlusMark />
          <Text
            variant="body"
            tone="ink"
            style={{ fontFamily: fonts.bodySemibold }}
            className="ml-2"
          >
            {strings.map.report}
          </Text>
        </PressPill>
      </View>

      {/* SOS — compact, red, distinct shape. */}
      <View className="ml-3">
        <PressPill
          onPress={onSos}
          accessibilityLabel={strings.sos.title}
          style={{ backgroundColor: colors.sos }}
          className="h-14 w-14 items-center justify-center"
        >
          <Text
            variant="caption"
            tone="onColor"
            style={{ fontFamily: fonts.bodyBold, letterSpacing: 0.5 }}
          >
            {strings.map.sos}
          </Text>
        </PressPill>
      </View>
    </View>
  );
}

/** A small marigold-on-ink plus so Report reads as "add a report". */
function PlusMark(): React.JSX.Element {
  return (
    <View
      style={{
        width: 18,
        height: 18,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View
        style={{
          position: "absolute",
          width: 14,
          height: 2,
          borderRadius: 1,
          backgroundColor: colors.ink,
        }}
      />
      <View
        style={{
          position: "absolute",
          width: 2,
          height: 14,
          borderRadius: 1,
          backgroundColor: colors.ink,
        }}
      />
    </View>
  );
}
