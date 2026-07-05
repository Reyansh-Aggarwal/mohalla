/**
 * The fixed pin at the centre of the location preview. Not the map's CasePin
 * (that's the live-map marker, left untouched) — this is a lightweight
 * placement pin the map pans beneath.
 *
 * Motion: while the fix is still coming in it shows a soft breathing dot below
 * (a quiet "working" cue, the same pulse language as the live map — low opacity,
 * reduced-motion aware). Once placed, it's a calm static marigold pin. Nothing
 * showy: this is a utility surface, not a celebration.
 */

import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

import { colors, motion } from "@/ui/tokens";

const easeOut = Easing.bezier(...motion.easeOut);
const HEAD = 28;

export type CenterPinProps = {
  /** True while the device fix is still being fetched. */
  fetching: boolean;
};

export function CenterPin({ fetching }: CenterPinProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (!fetching || reduceMotion) {
      pulse.value = 0;
      return;
    }
    pulse.value = withRepeat(
      withTiming(1, { duration: 1600, easing: easeOut }),
      -1,
      false,
    );
    return () => {
      cancelAnimation(pulse);
    };
  }, [fetching, reduceMotion, pulse]);

  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 1.1 }],
    opacity: (1 - pulse.value) * 0.22,
  }));

  return (
    <View
      style={{ alignItems: "center", justifyContent: "center" }}
      pointerEvents="none"
    >
      {/* Lift the pin by roughly its own height so the stem tip sits on the
          exact centre of the preview (where the coordinate is read). */}
      <View style={{ alignItems: "center", marginBottom: HEAD + 6 }}>
        {/* Breathing halo — only while locating. */}
        {fetching ? (
          <Animated.View
            style={[
              {
                position: "absolute",
                top: 0,
                width: HEAD,
                height: HEAD,
                borderRadius: HEAD / 2,
                backgroundColor: colors.marigold,
              },
              haloStyle,
            ]}
          />
        ) : null}

        {/* Head + stem. */}
        <View
          style={{
            width: HEAD,
            height: HEAD,
            borderRadius: HEAD / 2,
            backgroundColor: colors.marigold,
            borderColor: colors.whitewash,
            borderWidth: 3,
            shadowColor: colors.ink,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.22,
            shadowRadius: 4,
            elevation: 4,
          }}
        />
        <Svg width={12} height={8} viewBox="0 0 12 8" style={{ marginTop: -2 }}>
          <Circle cx={6} cy={2} r={3} fill={colors.marigold} />
        </Svg>
      </View>
    </View>
  );
}
