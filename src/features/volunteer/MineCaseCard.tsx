/**
 * MineCaseCard — one claimed case in the volunteer's "Mine" list.
 *
 * Thumbnail, category, mono `id · relative time`, status chip, one-line
 * description. Tapping the row body opens the case detail; a quiet **Manage**
 * affordance opens the ManageCaseSheet (post update / resolve). A resolved case
 * stays in Mine (a record of what you closed) but drops the Manage action.
 *
 * Motion: press feedback only (scale 0.98, micro, reduced-motion aware) — the
 * same "the row is heard" feel as MyReportCard. A tens/day surface; restrained.
 */

import { useCallback } from "react";
import { Image, Pressable, View, type PressableProps } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { StatusBadge, Text } from "@/ui";
import { colors, fonts, motion, radius } from "@/ui/tokens";
import type { Case } from "@/data";
import { strings } from "@/lib/strings";
import { relativeTime } from "@/lib/time";
import { CategoryGlyph, displayStatus } from "@/features/map";

const easeOut = Easing.bezier(...motion.easeOut);

export type MineCaseCardProps = {
  case: Case;
  onPress: (id: string) => void;
  onManage: (id: string) => void;
};

export function MineCaseCard({
  case: c,
  onPress,
  onManage,
}: MineCaseCardProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const status = displayStatus(c);
  const thumb = c.media[0]?.uri ?? null;
  const isResolved = c.status === "resolved";

  const onPressIn = useCallback<NonNullable<PressableProps["onPressIn"]>>(() => {
    scale.value = reduceMotion
      ? 1
      : withTiming(0.98, { duration: motion.duration.micro, easing: easeOut });
  }, [reduceMotion, scale]);
  const onPressOut = useCallback<NonNullable<PressableProps["onPressOut"]>>(() => {
    scale.value = withTiming(1, { duration: motion.duration.micro, easing: easeOut });
  }, [scale]);
  const rowStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const description =
    c.description.trim().length > 0
      ? c.description.trim()
      : strings.myReports.noDescription;

  return (
    <Animated.View style={rowStyle}>
      <View
        style={{ borderRadius: radius.card }}
        className="bg-whitewash border border-ink/8 p-3"
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${strings.category[c.category].label}, ${c.id}, ${strings.status[status]}`}
          onPress={() => onPress(c.id)}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          className="flex-row items-stretch"
        >
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: radius.input,
              overflow: "hidden",
              backgroundColor: "rgba(52,81,143,0.06)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {thumb ? (
              <Image
                source={{ uri: thumb }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
            ) : (
              <CategoryGlyph category={c.category} color={colors.indigo} size={24} />
            )}
          </View>

          <View className="flex-1 ml-3 justify-center">
            <View className="flex-row items-center justify-between">
              <Text variant="section" numberOfLines={1} className="flex-1 mr-2">
                {strings.category[c.category].label}
              </Text>
              <StatusBadge status={status} />
            </View>

            <View className="flex-row items-center mt-0.5">
              <Text variant="mono" tone="muted">
                {c.id}
              </Text>
              <Text variant="mono" tone="muted" className="mx-1.5">
                ·
              </Text>
              <Text variant="mono" tone="muted">
                {relativeTime(c.createdAt)}
              </Text>
            </View>

            <Text
              variant="secondary"
              tone="secondary"
              numberOfLines={1}
              className="mt-1"
            >
              {description}
            </Text>
          </View>
        </Pressable>

        {/* Manage affordance — only while the case is still open. */}
        {!isResolved ? (
          <View className="mt-3">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.volunteer.manage}
              onPress={() => onManage(c.id)}
              style={{
                height: 44,
                borderRadius: radius.input,
                backgroundColor: "rgba(52,81,143,0.10)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text variant="body" tone="indigo" style={{ fontFamily: fonts.bodySemibold }}>
                {strings.volunteer.manage}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    </Animated.View>
  );
}
