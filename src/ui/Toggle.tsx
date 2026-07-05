import { useCallback, useEffect } from "react";
import { Pressable } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { colors, inkAlpha, motion } from "./tokens";

/**
 * A small switch. The knob slides and the track colour crossfades on change —
 * transform + opacity only (GPU), micro duration, reduced-motion snaps the
 * knob. On (indigo track) reads as a set preference; colour means "chosen".
 * Used for the report flow's anonymous toggle and settings later.
 */

const easeOut = Easing.bezier(...motion.easeOut);

const TRACK_W = 48;
const TRACK_H = 28;
const KNOB = 22;
const TRAVEL = TRACK_W - KNOB - 6; // 3px inset each side

export type ToggleProps = {
  value: boolean;
  onChange: (value: boolean) => void;
  accessibilityLabel: string;
};

export function Toggle({
  value,
  onChange,
  accessibilityLabel,
}: ToggleProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(value ? 1 : 0);

  // Retarget from the current position on every change — interruptible.
  useEffect(() => {
    progress.value = reduceMotion
      ? value
        ? 1
        : 0
      : withTiming(value ? 1 : 0, {
          duration: motion.duration.micro,
          easing: easeOut,
        });
  }, [value, reduceMotion, progress]);

  const knobStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.value * TRAVEL }],
  }));
  const onTrackStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const toggle = useCallback(() => onChange(!value), [onChange, value]);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={accessibilityLabel}
      onPress={toggle}
      hitSlop={8}
      style={{
        width: TRACK_W,
        height: TRACK_H,
        borderRadius: TRACK_H / 2,
        backgroundColor: inkAlpha.press,
        justifyContent: "center",
      }}
    >
      {/* On-state track colour, crossfaded over the off track. */}
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            borderRadius: TRACK_H / 2,
            backgroundColor: colors.indigo,
          },
          onTrackStyle,
        ]}
      />
      <Animated.View
        style={[
          {
            width: KNOB,
            height: KNOB,
            borderRadius: KNOB / 2,
            marginLeft: 3,
            backgroundColor: colors.whitewash,
            shadowColor: colors.ink,
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.2,
            shadowRadius: 2,
            elevation: 2,
          },
          knobStyle,
        ]}
      />
    </Pressable>
  );
}
