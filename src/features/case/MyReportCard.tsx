/**
 * MyReportCard — one row in the My reports list.
 *
 * Thumbnail, category label, mono case id, a status chip (status colour as
 * chip), a relative time, and a one-line description. Taps through to the case
 * detail. Flat card, hairline border, radius 16 (CLAUDE.md) — no shadow.
 *
 * Motion: press feedback only (scale 0.98, 150ms, reduced-motion aware) — the
 * same "the row is heard" feedback the Button uses. The list itself staggers
 * its rows in (handled by the screen via Reanimated entering); a row is a
 * tens/day element so it gets restrained motion, not delight.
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
import { colors, motion, radius } from "@/ui/tokens";
import type { Case } from "@/data";
import { strings } from "@/lib/strings";
import { relativeTime } from "@/lib/time";
import { CategoryGlyph, displayStatus } from "@/features/map";

const easeOut = Easing.bezier(...motion.easeOut);

export type MyReportCardProps = {
  case: Case;
  onPress: (id: string) => void;
};

export function MyReportCard({ case: c, onPress }: MyReportCardProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const status = displayStatus(c);
  const thumb = c.media[0]?.uri ?? null;

  const onPressIn = useCallback<NonNullable<PressableProps["onPressIn"]>>(() => {
    scale.value = reduceMotion
      ? 1
      : withTiming(0.98, { duration: motion.duration.micro, easing: easeOut });
  }, [reduceMotion, scale]);

  const onPressOut = useCallback<NonNullable<PressableProps["onPressOut"]>>(() => {
    scale.value = withTiming(1, { duration: motion.duration.micro, easing: easeOut });
  }, [scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const description =
    c.description.trim().length > 0
      ? c.description.trim()
      : strings.myReports.noDescription;

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${strings.category[c.category].label}, ${c.id}, ${strings.status[status]}`}
        onPress={() => onPress(c.id)}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={{ borderRadius: radius.card }}
        className="flex-row items-stretch bg-whitewash border border-ink/8 p-3"
      >
        {/* Thumbnail (or a quiet tinted glyph tile). */}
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
    </Animated.View>
  );
}
