/**
 * Step 2 — Category. The four kinds as large tappable cards, each with its
 * domain glyph (reused from the map feature — the glyph encodes the report
 * category, a domain concept, so it's shared, not duplicated) and a one-line
 * helper. Selection is single; the chosen card lifts to a quiet ink-tinted fill
 * with a marigold hairline — colour still means "chosen", not decoration.
 *
 * `dead` keeps its dignified label and helper ("Passed away", "Needs a
 * respectful pickup") straight from the strings module — never cutesy.
 *
 * Press feedback matches the Button primitive (scale 0.97, micro, reduced-motion
 * aware) so every pressable in the flow feels the same.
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
import { colors, motion, radius } from "@/ui/tokens";
import { strings } from "@/lib/strings";
import type { Category } from "@/data";
import { CategoryGlyph } from "@/features/map";

const CATEGORIES: readonly Category[] = [
  "injured",
  "abuse",
  "stray_hazard",
  "dead",
];

const easeOut = Easing.bezier(...motion.easeOut);

export type CategoryStepProps = {
  value: Category | null;
  onChange: (category: Category) => void;
};

export function CategoryStep({
  value,
  onChange,
}: CategoryStepProps): React.JSX.Element {
  return (
    <View className="flex-1">
      <Text variant="title">{strings.report.categoryPrompt}</Text>
      <View className="mt-5" style={{ gap: 12 }}>
        {CATEGORIES.map((category) => (
          <CategoryCard
            key={category}
            category={category}
            selected={value === category}
            onPress={() => onChange(category)}
          />
        ))}
      </View>
    </View>
  );
}

function CategoryCard({
  category,
  selected,
  onPress,
}: {
  category: Category;
  selected: boolean;
  onPress: () => void;
}): React.JSX.Element {
  const scale = useSharedValue(1);
  const reduceMotion = useReducedMotion();
  const copy = strings.category[category];

  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const onPressIn = useCallback(() => {
    scale.value = reduceMotion
      ? 1
      : withTiming(0.98, { duration: motion.duration.micro, easing: easeOut });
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
        accessibilityState={{ selected }}
        accessibilityLabel={copy.label}
        accessibilityHint={copy.hint}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={{
          borderRadius: radius.card,
          borderWidth: 1,
          borderColor: selected ? colors.marigold : "rgba(31,36,55,0.08)",
          backgroundColor: selected ? "rgba(31,36,55,0.04)" : colors.whitewash,
        }}
        className="flex-row items-center p-4"
      >
        {/* Glyph tile — quiet indigo wash so the card stays calm until chosen. */}
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: radius.input,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: selected
              ? "rgba(240,160,40,0.14)"
              : "rgba(52,81,143,0.06)",
          }}
        >
          <CategoryGlyph
            category={category}
            color={selected ? colors.marigold : colors.indigo}
            size={26}
          />
        </View>

        <View className="flex-1 ml-4">
          <Text variant="section">{copy.label}</Text>
          <Text variant="secondary" tone="secondary" className="mt-0.5">
            {copy.hint}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}
