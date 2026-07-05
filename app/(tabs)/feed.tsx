/**
 * Community feed — the real Phase 7 screen (replaces the placeholder).
 *
 * A live list of neighbourhood posts off `useFeed` (subscribeFeed +
 * subscribeCurrentUser; newest first). Each PostCard carries like / comment /
 * share; comments expand in place (no new route). Composing happens in the
 * ComposeSheet, opened by this screen's ONE marigold action — a floating pill
 * above the tab bar, the same CTA idiom as the map's Report pill
 * (app/(tabs)/index.tsx → FloatingActions). Every other action on the feed
 * stays quiet (ink / indigo); status colours never appear here.
 *
 * Ships loading / error(+retry) / empty, all in voice.
 *
 * Motion (named — animation-vocabulary):
 *  - **List stagger** (fade-up): cards enter with FadeInDown 30ms apart, capped
 *    at 8, via Reanimated layout animators (honour OS reduced motion) — matches
 *    app/volunteer.tsx exactly.
 *  - Everything else lives in the components (like pop, comment expand, sheet
 *    rise/fall, post settle, press feedback).
 */

import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { OfflineNotice, Text } from "@/ui";
import { colors, elevation, fonts, motion, radius } from "@/ui/tokens";
import { strings } from "@/lib/strings";
import { useOnline } from "@/lib/connectivity";
import { ComposeSheet, PostCard, useFeed } from "@/features/feed";

const easeOut = Easing.bezier(...motion.easeOut);

/** Cap the entrance stagger so a long list doesn't cascade for a second. */
const STAGGER_CAP = 8;
const STAGGER_STEP_MS = 30;

/** Tab-bar height mirrors app/(tabs)/_layout.tsx (56 + bottom inset). */
const TAB_BAR_BASE = 56;

export default function FeedScreen(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const online = useOnline();
  const { posts, currentUser, loading, error, retry, authorName } = useFeed();
  const [composing, setComposing] = useState(false);

  const bottomOffset = TAB_BAR_BASE + insets.bottom + 16;

  const header = (
    <View className="px-5 pt-4 pb-2">
      <Text variant="display">{strings.feed.title}</Text>
      <Text variant="body" tone="secondary" className="mt-1.5">
        {strings.feed.subtitle}
      </Text>
    </View>
  );

  const offline = !online ? <OfflineNotice className="mx-5 mb-2" /> : null;

  // ── Loading. ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <SafeAreaView edges={["top"]} className="flex-1 bg-whitewash">
        {header}
        {offline}
        <View className="flex-1 items-center justify-center px-8">
          <ActivityIndicator color={colors.indigo} />
          <Text variant="body" tone="secondary" className="mt-3">
            {strings.feed.loading}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ── Error. ────────────────────────────────────────────────────────────────
  if (error) {
    return (
      <SafeAreaView edges={["top"]} className="flex-1 bg-whitewash">
        {header}
        {offline}
        <View className="flex-1 items-center justify-center px-8">
          <Text variant="title" className="text-center">
            {strings.feed.errorTitle}
          </Text>
          <Text variant="body" tone="secondary" className="mt-2 text-center">
            {strings.feed.errorBody}
          </Text>
          <Pressable accessibilityRole="button" onPress={retry} hitSlop={10} className="mt-4">
            <Text variant="caption" tone="indigo">
              {strings.feed.retry}
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ── The feed. ─────────────────────────────────────────────────────────────
  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-whitewash">
      {header}
      {offline}

      {posts.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8" style={{ paddingBottom: 96 }}>
          <Text variant="title" className="text-center">
            {strings.feed.emptyTitle}
          </Text>
          <Text
            variant="body"
            tone="secondary"
            className="mt-2 text-center"
            style={{ maxWidth: 300 }}
          >
            {strings.feed.emptyBody}
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{
            padding: 20,
            paddingTop: 8,
            paddingBottom: bottomOffset + 72,
          }}
          showsVerticalScrollIndicator={false}
        >
          {posts.map((post, i) => (
            <Animated.View
              key={post.id}
              entering={FadeInDown.duration(250).delay(
                Math.min(i, STAGGER_CAP) * STAGGER_STEP_MS,
              )}
              style={{ marginBottom: 12 }}
            >
              <PostCard
                post={post}
                currentUserId={currentUser?.id ?? null}
                authorName={authorName}
              />
            </Animated.View>
          ))}
        </ScrollView>
      )}

      {/* The screen's ONE marigold — the compose entry, floating clear of the
          tab bar in the map's Report-CTA idiom. */}
      {currentUser ? (
        <View
          style={{ position: "absolute", left: 16, right: 16, bottom: bottomOffset }}
          pointerEvents="box-none"
        >
          <ComposePill onPress={() => setComposing(true)} />
        </View>
      ) : null}

      {composing && currentUser ? (
        <ComposeSheet authorId={currentUser.id} onClose={() => setComposing(false)} />
      ) : null}
    </SafeAreaView>
  );
}

/** The marigold compose pill — same shape, elevation, and press feedback as the
 *  map's Report pill (FloatingActions). */
function ComposePill({ onPress }: { onPress: () => void }): React.JSX.Element {
  const scale = useSharedValue(1);
  const reduceMotion = useReducedMotion();
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const onPressIn = useCallback(() => {
    scale.value = reduceMotion
      ? 1
      : withTiming(0.97, { duration: motion.duration.micro, easing: easeOut });
  }, [reduceMotion, scale]);
  const onPressOut = useCallback(() => {
    scale.value = withTiming(1, { duration: motion.duration.micro, easing: easeOut });
  }, [scale]);

  return (
    <Animated.View style={animated}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={strings.feed.compose}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[
          {
            height: 56,
            borderRadius: radius.pill,
            backgroundColor: colors.marigold,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 24,
          },
          elevation.float,
        ]}
      >
        <PlusMark />
        <Text variant="body" tone="ink" style={{ fontFamily: fonts.bodySemibold }} className="ml-2">
          {strings.feed.compose}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

/** A small ink plus so the pill reads as "add a post" — mirrors the map's. */
function PlusMark(): React.JSX.Element {
  return (
    <View style={{ width: 18, height: 18, alignItems: "center", justifyContent: "center" }}>
      <View
        style={{
          position: "absolute",
          width: 14,
          height: 2,
          borderRadius: 1,
          backgroundColor: colors.ink,
        }}
      />
      <View
        style={{
          position: "absolute",
          width: 2,
          height: 14,
          borderRadius: 1,
          backgroundColor: colors.ink,
        }}
      />
    </View>
  );
}
