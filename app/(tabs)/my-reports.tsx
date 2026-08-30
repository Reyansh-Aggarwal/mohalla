/**
 * My reports — the reporter's own cases and where each one stands.
 *
 * Lists the current user's reports (live off `subscribeCases`, so a volunteer
 * acknowledging or resolving one of your reports updates its chip here without
 * a refresh). Each row: thumbnail, category, mono id, status chip, relative
 * time, one-line description — tap through to the case detail.
 *
 * Motion: rows enter with a small **staggered fade-up** (FadeInDown, 30ms
 * apart) on first paint — a tens/day surface, so the motion is restrained, not
 * delightful; it just makes the list feel like it's arriving, not popping. The
 * stagger is capped so a long list doesn't cascade for a second. Reanimated's
 * layout animators honour OS reduced motion (degrade to a plain fade).
 *
 * States: loading (spinner line), error (retryable), and an inviting empty
 * state in the branded voice.
 */

import { useCallback } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { FlatList } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { ClipboardPawArt, OfflineNotice, Text } from "@/ui";
import { colors, motion } from "@/ui/tokens";
import { dockClearance } from "@/ui/tabDock";
import { strings } from "@/lib/strings";
import { useOnline } from "@/lib/connectivity";
import type { Case } from "@/data";
import { MyReportCard, useMyReports } from "@/features/case";

/** Cap the entrance stagger so a long list doesn't cascade too long. */
const STAGGER_MS = 30;
const STAGGER_CAP = 8;

export default function MyReportsScreen(): React.JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const online = useOnline();
  const { cases, loading, error, retry } = useMyReports();

  const openCase = useCallback(
    (id: string) => router.push(`/case/${id}`),
    [router],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: Case; index: number }) => (
      <Animated.View
        entering={FadeInDown.duration(motion.duration.standard)
          .delay(Math.min(index, STAGGER_CAP) * STAGGER_MS)
          .withInitialValues({ transform: [{ translateY: 10 }] })}
        className="mb-3"
      >
        <MyReportCard case={item} onPress={openCase} />
      </Animated.View>
    ),
    [openCase],
  );

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-whitewash">
      {/* Header — title in display, live count in mono (matches the map). */}
      <View className="px-5 pt-4 pb-2">
        <Text variant="display">{strings.myReports.title}</Text>
        {!loading && !error && cases.length > 0 ? (
          <Text variant="mono" tone="secondary" className="mt-1">
            {strings.myReports.count(cases.length)}
          </Text>
        ) : null}
      </View>

      {!online ? <OfflineNotice className="mx-5 mb-1" /> : null}

      {loading ? (
        <Centered>
          <ActivityIndicator color={colors.indigo} />
          <Text variant="body" tone="secondary" className="mt-3">
            {strings.myReports.loading}
          </Text>
        </Centered>
      ) : error ? (
        <Centered>
          <Text variant="section" className="text-center">
            {strings.myReports.errorTitle}
          </Text>
          <Text variant="secondary" tone="secondary" className="mt-1 text-center">
            {strings.myReports.errorBody}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={retry}
            hitSlop={10}
            className="mt-4"
          >
            <Text variant="caption" tone="indigo">
              {strings.myReports.retry}
            </Text>
          </Pressable>
        </Centered>
      ) : cases.length === 0 ? (
        <Centered>
          <ClipboardPawArt size={84} />
          <Text variant="title" className="mt-4 text-center">
            {strings.myReports.emptyTitle}
          </Text>
          <Text
            variant="body"
            tone="secondary"
            className="mt-2 text-center"
            style={{ maxWidth: 300 }}
          >
            {strings.myReports.emptyBody}
          </Text>
        </Centered>
      ) : (
        <FlatList
          data={cases}
          keyExtractor={(c) => c.id}
          renderItem={renderItem}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 12,
            // Clear the floating dock so the last row isn't hidden behind it.
            paddingBottom: dockClearance(insets.bottom) + 24,
          }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

/** Centred column for the loading / error / empty states. */
function Centered({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <View className="flex-1 items-center justify-center px-8">{children}</View>
  );
}
