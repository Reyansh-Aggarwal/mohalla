import { Platform, type ColorValue } from "react-native";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { strings } from "@/lib/strings";
import { colors, fonts, inkAlpha } from "@/ui/tokens";
import {
  MapPinIcon,
  ReportsIcon,
  FeedIcon,
  ProfileIcon,
  type IconProps,
} from "@/ui/icons";

type TabIcon = (props: IconProps) => React.JSX.Element;

/** Wrap an icon so expo-router's { color, focused } maps to our icon API.
 *  The tab bar only ever supplies our own hex tints (ink / marigold), so
 *  coercing ColorValue → string here is safe. */
function tabIcon(Icon: TabIcon) {
  return function Rendered({
    color,
    focused,
  }: {
    color: ColorValue;
    focused: boolean;
  }): React.JSX.Element {
    return <Icon color={String(color)} active={focused} size={24} />;
  };
}

export default function TabsLayout(): React.JSX.Element {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.marigold,
        tabBarInactiveTintColor: colors.ink,
        tabBarStyle: {
          backgroundColor: colors.whitewash,
          borderTopColor: inkAlpha.border,
          borderTopWidth: 1,
          height: 56 + insets.bottom,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 8),
          // Flat surface — elevation is reserved for the floating layer.
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarLabelStyle: {
          fontFamily: fonts.bodyMedium,
          fontSize: 11,
          marginTop: 2,
        },
        tabBarItemStyle: Platform.select({
          default: { paddingVertical: 2 },
        }),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: strings.tabs.map,
          tabBarIcon: tabIcon(MapPinIcon),
        }}
      />
      <Tabs.Screen
        name="my-reports"
        options={{
          title: strings.tabs.myReports,
          tabBarIcon: tabIcon(ReportsIcon),
        }}
      />
      <Tabs.Screen
        name="feed"
        options={{
          title: strings.tabs.feed,
          tabBarIcon: tabIcon(FeedIcon),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: strings.tabs.profile,
          tabBarIcon: tabIcon(ProfileIcon),
        }}
      />
    </Tabs>
  );
}
