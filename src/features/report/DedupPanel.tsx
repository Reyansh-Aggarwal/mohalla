/**
 * Dedup check — shown before submit when `findNearbyCases` returns matches
 * within the tight radius. Prevents five reports for one dog.
 *
 * Lists the nearby open case(s) as small cards (photo thumb, category, mono case
 * id, distance in metres from the report point via the shared haversine util).
 * Tapping a card opens that case. The user can still proceed ("Report anyway")
 * or abandon ("It's the same animal").
 *
 * This is a panel the parent overlays on the details step (a bottom card that
 * rises), not a separate step — the flow stays continuous.
 */

import { Image, Pressable, View } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeOutDown } from "react-native-reanimated";

import { Button, Card, Text } from "@/ui";
import { colors, elevation, inkAlpha, motion, radius } from "@/ui/tokens";
import { distanceMeters, type Case, type GeoLocation } from "@/data";
import { strings } from "@/lib/strings";
import { CategoryGlyph } from "@/features/map";

export type DedupPanelProps = {
  /** Nearby matches, nearest first. */
  matches: Case[];
  /** The report's location — distances are measured from here. */
  from: GeoLocation;
  onReportAnyway: () => void;
  onAbandon: () => void;
  onViewCase: (id: string) => void;
};

export function DedupPanel({
  matches,
  from,
  onReportAnyway,
  onAbandon,
  onViewCase,
}: DedupPanelProps): React.JSX.Element {
  return (
    <View
      style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
      pointerEvents="box-none"
    >
      {/* Scrim — a quiet ink veil that fades in behind the panel. */}
      <Animated.View
        entering={FadeIn.duration(motion.duration.standard)}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          backgroundColor: "rgba(31,36,55,0.28)",
        }}
      >
        <Pressable style={{ flex: 1 }} accessibilityLabel={strings.dedup.title} onPress={onAbandon} />
      </Animated.View>

      {/* The panel rises from the bottom (deliberate, 250ms), leaves snappier. */}
      <Animated.View
        entering={FadeInDown.duration(motion.duration.standard).withInitialValues({
          transform: [{ translateY: 32 }],
        })}
        exiting={FadeOutDown.duration(motion.duration.micro)}
        style={{ position: "absolute", left: 16, right: 16, bottom: 16 }}
      >
        <Card style={elevation.float}>
          <Text variant="title">{strings.dedup.title}</Text>
          <Text variant="secondary" tone="secondary" className="mt-2">
            {strings.dedup.body}
          </Text>

          <View className="mt-4" style={{ gap: 10 }}>
            {matches.map((c) => (
              <NearbyCaseCard
                key={c.id}
                case={c}
                meters={Math.round(distanceMeters(from, c.location))}
                onPress={() => onViewCase(c.id)}
              />
            ))}
          </View>

          <View className="mt-5" style={{ gap: 12 }}>
            <Button
              label={strings.dedup.reportAnyway}
              onPress={onReportAnyway}
            />
            <Button
              label={strings.dedup.viewExisting}
              variant="ghost"
              onPress={onAbandon}
            />
          </View>
        </Card>
      </Animated.View>
    </View>
  );
}

function NearbyCaseCard({
  case: c,
  meters,
  onPress,
}: {
  case: Case;
  meters: number;
  onPress: () => void;
}): React.JSX.Element {
  const thumb = c.media[0]?.uri ?? null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${strings.category[c.category].label}, ${c.id}`}
      onPress={onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        borderRadius: radius.input,
        borderWidth: 1,
        borderColor: inkAlpha.border,
        padding: 8,
      }}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 10,
          overflow: "hidden",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "rgba(52,81,143,0.06)",
        }}
      >
        {thumb ? (
          <Image
            source={{ uri: thumb }}
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
          />
        ) : (
          <CategoryGlyph category={c.category} color={colors.indigo} size={22} />
        )}
      </View>
      <View className="flex-1 ml-3">
        <Text variant="section" numberOfLines={1}>
          {strings.category[c.category].label}
        </Text>
        <View className="flex-row items-center mt-0.5">
          <Text variant="mono" tone="muted">
            {c.id}
          </Text>
          <Text variant="mono" tone="secondary" className="ml-3">
            {strings.dedup.distanceAway(meters)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}
