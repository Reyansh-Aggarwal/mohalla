/**
 * CaseCallout — the branded card that rises from the bottom when a pin is
 * tapped. Not a native map callout bubble (those can't carry our type or the
 * StatusBadge cleanly); it's our `Card` primitive on the floating layer.
 *
 * Motion (named before built):
 *  - **Slide-in + scale-in** from the bottom: the card enters translateY 24→0
 *    and scale 0.96→1 with a strong ease-out — a deliberate, calm rise. Exit is
 *    snappier (system response), per the asymmetric-timing rule.
 *  - **Reduced motion**: enters as a plain **fade-in**, no travel.
 *
 * Content: thumbnail, category + status badge, distance in mono, one-line
 * description, and the single "View case" action (routes to the case detail
 * stub). Distance is measured from the mock "you"; the copy lives in strings.
 */

import { Image, Pressable, View } from "react-native";
import Animated, {
  FadeInDown,
  FadeOutDown,
} from "react-native-reanimated";

import { Button, Card, StatusBadge, Text } from "@/ui";
import { colors, elevation, motion, radius } from "@/ui/tokens";
import { distanceMeters, type Case } from "@/data";
import { strings } from "@/lib/strings";
import { CategoryGlyph } from "./CategoryGlyph";
import { displayStatus } from "./pinVisual";
import { MOCK_USER_LOCATION } from "./mapStyle";

/**
 * Asymmetric enter/exit (review-animations #9): the card rises in deliberately
 * (250ms, translate + fade from below), and leaves snappier (160ms) — a system
 * response. Reanimated's layout animators respect the OS reduced-motion setting
 * (they degrade to a plain fade), so we don't branch by hand.
 */
const enterAnim = FadeInDown.duration(motion.duration.standard).withInitialValues(
  { transform: [{ translateY: 24 }] },
);
const exitAnim = FadeOutDown.duration(motion.duration.micro);

/** Format the distance from "you" to a case in the branded mono line. */
function distanceLine(c: Case): string {
  const m = Math.round(distanceMeters(MOCK_USER_LOCATION, c.location));
  if (m < 1000) return strings.map.distanceMeters(m);
  return strings.map.distanceKm((m / 1000).toFixed(1));
}

export type CaseCalloutProps = {
  case: Case;
  onViewCase: (id: string) => void;
  onDismiss: () => void;
  /** Distance from the bottom of the screen (clears the floating actions). */
  bottomOffset: number;
};

export function CaseCallout({
  case: c,
  onViewCase,
  onDismiss,
  bottomOffset,
}: CaseCalloutProps): React.JSX.Element {
  const status = displayStatus(c);
  const thumb = c.media[0]?.uri ?? null;
  const reporter = c.anonymous ? strings.map.anonymous : null;

  return (
    <Animated.View
      entering={enterAnim}
      exiting={exitAnim}
      style={{ position: "absolute", left: 16, right: 16, bottom: bottomOffset }}
    >
      <Card style={elevation.float} className="flex-row items-stretch p-3">
        {/* Thumbnail. Falls back to a quiet tinted glyph tile if no media. */}
        <View
          style={{
            width: 64,
            height: 64,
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
            <CategoryGlyph
              category={c.category}
              color={colors.indigo}
              size={26}
            />
          )}
        </View>

        <View className="flex-1 ml-3 justify-center">
          <View className="flex-row items-center justify-between">
            <Text variant="section" numberOfLines={1} className="flex-1 mr-2">
              {strings.category[c.category].label}
            </Text>
            <StatusBadge status={status} />
          </View>

          <Text variant="mono" tone="secondary" className="mt-0.5">
            {distanceLine(c)}
          </Text>

          <Text
            variant="secondary"
            tone="secondary"
            numberOfLines={1}
            className="mt-1"
          >
            {reporter ?? c.description}
          </Text>
        </View>
      </Card>

      {/* Action row — the one forward action, plus a quiet dismiss. */}
      <View className="flex-row items-center mt-2">
        <View className="flex-1">
          <Button
            label={strings.map.viewCase}
            variant="secondary"
            size="md"
            onPress={() => onViewCase(c.id)}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.actions.back}
          onPress={onDismiss}
          hitSlop={10}
          className="ml-3 px-3 h-11 items-center justify-center"
        >
          <Text variant="caption" tone="muted">
            {strings.actions.back}
          </Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}
