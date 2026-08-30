/**
 * Tabs shell — a detached, floating, pill-shaped dock instead of an edge-to-edge
 * bar. The three screens (map, my reports, profile) run full-bleed *under*
 * the dock, which floats above the bottom safe-area inset on the elevation.float
 * layer (whitewash pill, hairline ink/8% border, soft single shadow).
 *
 * Active-state treatment (CLAUDE.md — "marigold is spent, not sprayed"):
 *  - The active icon is NOT tinted marigold (contrast is too low at 24px). It
 *    stays ink and switches to its filled variant (icons.tsx `active`).
 *  - The ONE marigold in the dock is a small dot that **travels** under the
 *    active item — a continuity transition (250ms ease-in-out, tokens.motion),
 *    snapping instantly under prefers-reduced-motion. Named motion
 *    (animation-vocabulary): "sliding-pill indicator" / travelling underline.
 *
 * Geometry lives in one place (src/ui/tabDock.ts) so screens can reserve the
 * right bottom clearance without duplicating magic numbers.
 */

import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { Tabs } from "expo-router";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { Text } from "@/ui";
import { colors, elevation, fonts, inkAlpha, motion } from "@/ui/tokens";
import {
  DOCK_BOTTOM_GAP,
  DOCK_HEIGHT,
  DOCK_HORIZONTAL_MARGIN,
} from "@/ui/tabDock";
import { strings } from "@/lib/strings";
import {
  MapPinIcon,
  ReportsIcon,
  ProfileIcon,
  type IconProps,
} from "@/ui/icons";

type TabIcon = (props: IconProps) => React.JSX.Element;

/** Route name → icon. Keyed by the file/route name expo-router assigns. */
const TAB_ICONS: Record<string, TabIcon> = {
  index: MapPinIcon,
  "my-reports": ReportsIcon,
  profile: ProfileIcon,
};

const DOT_SIZE = 5;
const easeInOut = Easing.bezier(...motion.easeInOut);

export default function TabsLayout(): React.JSX.Element {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <FloatingTabDock {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: strings.tabs.map }} />
      <Tabs.Screen
        name="my-reports"
        options={{ title: strings.tabs.myReports }}
      />
      <Tabs.Screen name="profile" options={{ title: strings.tabs.profile }} />
    </Tabs>
  );
}

/** The floating pill dock. Equal-width items; a marigold dot slides to the
 *  active one. */
function FloatingTabDock({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [trackWidth, setTrackWidth] = useState(0);

  const count = state.routes.length;
  const itemWidth = trackWidth > 0 ? trackWidth / count : 0;

  const dotX = useSharedValue(0);

  // Slide (or snap) the dot to the active item whenever the selection — or the
  // measured track width — changes. Transform-only; reduced motion snaps.
  useEffect(() => {
    if (itemWidth === 0) return;
    const center = itemWidth * state.index + itemWidth / 2 - DOT_SIZE / 2;
    dotX.value = reduceMotion
      ? center
      : withTiming(center, {
          duration: motion.duration.standard,
          easing: easeInOut,
        });
  }, [itemWidth, state.index, reduceMotion, dotX]);

  const dotStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: dotX.value }],
  }));

  return (
    <View
      pointerEvents="box-none"
      className="absolute"
      // Geometry from the single-source dock module (tabDock.ts) — kept inline.
      style={{
        left: DOCK_HORIZONTAL_MARGIN,
        right: DOCK_HORIZONTAL_MARGIN,
        bottom: insets.bottom + DOCK_BOTTOM_GAP,
      }}
    >
      <View
        onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
        className="flex-row items-stretch overflow-hidden rounded-pill border border-ink/8 bg-whitewash"
        // Height from the dock module; soft float shadow isn't Tailwind-expressible.
        style={[{ height: DOCK_HEIGHT }, elevation.float]}
      >
        {state.routes.map((route, index) => {
          const options = descriptors[route.key]?.options;
          const label =
            typeof options?.title === "string" ? options.title : route.name;
          const focused = state.index === index;
          const Icon = TAB_ICONS[route.name];

          const onPress = (): void => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = (): void => {
            navigation.emit({ type: "tabLongPress", target: route.key });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={options?.tabBarAccessibilityLabel ?? label}
              onPress={onPress}
              onLongPress={onLongPress}
              // px keeps the label off item edges at four-up widths; pb leaves
              // room for the travelling dot; active: is the pressed veil.
              className="min-h-11 flex-1 items-center justify-center px-1.5 pb-3 pt-1 active:opacity-60"
            >
              {Icon ? (
                <Icon
                  color={focused ? colors.ink : inkAlpha.secondary}
                  active={focused}
                  size={24}
                />
              ) : null}
              <Text
                variant="caption"
                numberOfLines={1}
                className={`mt-[3px] text-center ${focused ? "text-ink" : "text-ink/60"}`}
                // 11px / bodyMedium aren't in the type scale — kept inline.
                style={{ fontFamily: fonts.bodyMedium, fontSize: 11, lineHeight: 14 }}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}

        {/* The one marigold: a dot that slides under the active item. */}
        {itemWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            className="absolute bottom-2 left-0 h-[5px] w-[5px] rounded-full bg-marigold"
            // translateX from the reanimated shared value — must stay inline.
            style={dotStyle}
          />
        ) : null}
      </View>
    </View>
  );
}
