/**
 * SegmentedToggle — the quiet two-view switch for the dashboard (Nearby / Mine).
 *
 * A pill track with a sliding indicator behind the active label. Kept civic and
 * quiet: the track is a soft ink wash, the indicator is whitewash (not a status
 * colour — this is chrome, not state). The active label carries a count in mono.
 *
 * Motion (named before built — animation-vocabulary):
 *  - **Segment slide**: the indicator translates to the selected segment
 *    (standard, ease-out), interruptible (a spring/timing retarget from current
 *    position, not a keyframe restart). A frequently-tapped control, so the
 *    motion is small and quick — no delight.
 *  - **Reduced motion**: the indicator snaps (no translate). Transform + opacity
 *    only (GPU).
 */

import { useCallback, useEffect, useState } from "react";
import { LayoutChangeEvent, Pressable, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { Text } from "@/ui";
import { colors, motion } from "@/ui/tokens";

const easeOut = Easing.bezier(...motion.easeOut);

export type SegmentedToggleProps<T extends string> = {
  segments: readonly { key: T; label: string }[];
  value: T;
  onChange: (key: T) => void;
};

export function SegmentedToggle<T extends string>({
  segments,
  value,
  onChange,
}: SegmentedToggleProps<T>): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const [trackW, setTrackW] = useState(0);
  const activeIndex = Math.max(
    0,
    segments.findIndex((s) => s.key === value),
  );
  const count = segments.length;
  const segW = trackW > 0 ? (trackW - 8) / count : 0; // 4px inset each side

  const x = useSharedValue(0);
  useEffect(() => {
    const target = 4 + activeIndex * segW;
    x.value = reduceMotion
      ? target
      : withTiming(target, { duration: motion.duration.standard, easing: easeOut });
  }, [activeIndex, segW, reduceMotion, x]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
    width: segW,
  }));

  const onLayout = useCallback(
    (e: LayoutChangeEvent) => setTrackW(e.nativeEvent.layout.width),
    [setTrackW],
  );

  return (
    <View
      onLayout={onLayout}
      style={{
        height: 44,
        borderRadius: 9999,
        backgroundColor: "rgba(31,36,55,0.06)",
        flexDirection: "row",
        alignItems: "center",
        padding: 4,
      }}
    >
      {/* Sliding indicator (only once we know the width). */}
      {trackW > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              top: 4,
              bottom: 4,
              borderRadius: 9999,
              backgroundColor: colors.whitewash,
              shadowColor: colors.ink,
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.08,
              shadowRadius: 3,
              elevation: 1,
            },
            indicatorStyle,
          ]}
        />
      ) : null}

      {segments.map((s) => {
        const active = s.key === value;
        return (
          <Pressable
            key={s.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={s.label}
            onPress={() => onChange(s.key)}
            style={{ flex: 1, height: 36, alignItems: "center", justifyContent: "center" }}
          >
            <Text variant="body" tone={active ? "ink" : "secondary"}>
              {s.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
