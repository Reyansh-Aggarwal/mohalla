/**
 * Volunteer dashboard — the real Phase 6 screen (replaces the placeholder).
 *
 * A pushed route (not a tab), reached from Map and Profile. Two views via a
 * quiet segmented toggle:
 *  - **Nearby**: open cases near you, active SOS surfaced first then nearest
 *    first, each claimable inline. Distance in mono; SOS rows wear sos styling.
 *  - **Mine**: cases you've claimed, live — post an on-the-way update or resolve
 *    with proof via the ManageCaseSheet.
 *
 * Role gate: if the current user isn't a volunteer, an in-voice invitation with
 * a single marigold opt-in stands in for the whole surface.
 *
 * Data is live off `useVolunteerDashboard` — a claim moves a case out of Nearby
 * and into Mine on the next snapshot with no refetch, and reflects the
 * acknowledged status immediately. Every view ships loading / error / empty.
 *
 * Motion (named — animation-vocabulary):
 *  - **List stagger** (fade-up): rows enter with FadeInDown 30ms apart, capped
 *    at 8, via Reanimated layout animators (honour reduced motion). Claiming a
 *    case animates it out of Nearby via the list's exiting animator (FadeOut).
 *  - Everything else lives in the components (claim settle, resolve neem bloom,
 *    segment slide, press feedback).
 */

import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { OfflineNotice, Text } from "@/ui";
import { colors } from "@/ui/tokens";
import { strings } from "@/lib/strings";
import { useOnline } from "@/lib/connectivity";
import { useRepository } from "@/data";
import type { Case } from "@/data";
import {
  ManageCaseSheet,
  MineCaseCard,
  NearbyCaseCard,
  SegmentedToggle,
  VolunteerInvite,
  useVolunteerDashboard,
} from "@/features/volunteer";

type View2 = "nearby" | "mine";

/** Cap the entrance stagger so a long list doesn't cascade for a second. */
const STAGGER_CAP = 8;
const STAGGER_STEP_MS = 30;

export default function VolunteerScreen(): React.JSX.Element {
  const router = useRouter();
  const repo = useRepository();
  const online = useOnline();

  const { currentUser, nearby, mine, loading, error, retry } = useVolunteerDashboard();

  const [view, setView] = useState<View2>("nearby");
  /** A case-level banner when a claim was lost to someone else (direct, in-voice). */
  const [claimLost, setClaimLost] = useState(false);
  /** The case id whose ManageCaseSheet is open, or null. */
  const [managingId, setManagingId] = useState<string | null>(null);

  const managingCase: Case | null = useMemo(
    () => (managingId ? mine.find((c) => c.id === managingId) ?? null : null),
    [managingId, mine],
  );

  const openCase = useCallback((id: string) => router.push(`/case/${id}`), [router]);

  const claim = useCallback(
    async (id: string) => {
      if (!currentUser) throw new Error("no-user");
      setClaimLost(false);
      try {
        await repo.claimCase(id, currentUser.id);
      } catch (e) {
        // Already claimed by someone else — surface the direct line, refresh
        // (the live snapshot already dropped the case), and re-throw so the
        // card clears its claiming state.
        setClaimLost(true);
        throw e;
      }
    },
    [repo, currentUser],
  );

  const onManage = useCallback((id: string) => setManagingId(id), []);
  const closeManage = useCallback(() => setManagingId(null), []);

  const segments = useMemo(
    () =>
      [
        { key: "nearby" as const, label: strings.volunteer.tabNearby },
        { key: "mine" as const, label: strings.volunteer.tabMine },
      ] satisfies { key: View2; label: string }[],
    [],
  );

  // ── Frame (back header + title). ────────────────────────────────────────
  const header = (
    <View className="px-5 pt-2 pb-1">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={strings.actions.back}
        onPress={() => router.back()}
        hitSlop={12}
        className="self-start py-1"
      >
        <Text variant="body" tone="indigo">
          ← {strings.actions.back}
        </Text>
      </Pressable>
      <Text variant="display" className="mt-2">
        {strings.volunteer.title}
      </Text>
      <Text variant="body" tone="secondary" className="mt-1.5">
        {strings.volunteer.subtitle}
      </Text>
      {!online ? <OfflineNotice className="mt-3" /> : null}
    </View>
  );

  // ── Loading. ────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-whitewash">
        {header}
        <View className="flex-1 items-center justify-center px-8">
          <ActivityIndicator color={colors.indigo} />
          <Text variant="body" tone="secondary" className="mt-3">
            {strings.volunteer.loading}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ── Error. ──────────────────────────────────────────────────────────────
  if (error) {
    return (
      <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-whitewash">
        {header}
        <View className="flex-1 items-center justify-center px-8">
          <Text variant="title" className="text-center">
            {strings.volunteer.errorTitle}
          </Text>
          <Text variant="body" tone="secondary" className="mt-2 text-center">
            {strings.volunteer.errorBody}
          </Text>
          <Pressable accessibilityRole="button" onPress={retry} hitSlop={10} className="mt-4">
            <Text variant="caption" tone="indigo">
              {strings.volunteer.retry}
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ── Role gate: not a volunteer yet. ─────────────────────────────────────
  if (currentUser && !currentUser.isVolunteer) {
    return (
      <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-whitewash">
        {header}
        <VolunteerInvite onOptedIn={() => setView("nearby")} />
      </SafeAreaView>
    );
  }

  // ── The dashboard. ──────────────────────────────────────────────────────
  const listCount =
    view === "nearby"
      ? strings.volunteer.nearbyCount(nearby.length)
      : strings.volunteer.mineCount(mine.length);

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-whitewash">
      {header}

      <View className="px-5 pt-3">
        <SegmentedToggle segments={segments} value={view} onChange={setView} />
        <View className="flex-row items-center mt-3">
          <Text variant="caption" tone="muted" className="uppercase" style={{ letterSpacing: 0.6 }}>
            {view === "nearby" ? strings.volunteer.nearbyHeading : strings.volunteer.mineHeading}
          </Text>
          <Text variant="mono" tone="muted" className="ml-2">
            {listCount}
          </Text>
        </View>
      </View>

      {/* A lost-claim banner (direct, never apologetic). */}
      {claimLost ? (
        <View className="px-5 pt-3">
          <View
            style={{ borderRadius: 12, backgroundColor: "rgba(217,59,59,0.08)" }}
            className="px-3 py-2.5"
          >
            <Text variant="secondary" tone="sos">
              {strings.volunteer.alreadyClaimed}
            </Text>
          </View>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingTop: 12, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {view === "nearby" ? (
          nearby.length === 0 ? (
            <EmptyState
              title={strings.volunteer.emptyNearbyTitle}
              body={strings.volunteer.emptyNearbyBody}
            />
          ) : (
            nearby.map((n, i) => (
              <Animated.View
                key={n.case.id}
                entering={FadeInDown.duration(250).delay(Math.min(i, STAGGER_CAP) * STAGGER_STEP_MS)}
                exiting={FadeOut.duration(200)}
                style={{ marginBottom: 12 }}
              >
                <NearbyCaseCard
                  case={n.case}
                  distanceM={n.distanceM}
                  onPress={openCase}
                  onClaim={claim}
                />
              </Animated.View>
            ))
          )
        ) : mine.length === 0 ? (
          <EmptyState
            title={strings.volunteer.emptyMineTitle}
            body={strings.volunteer.emptyMineBody}
          />
        ) : (
          mine.map((c, i) => (
            <Animated.View
              key={c.id}
              entering={FadeInDown.duration(250).delay(Math.min(i, STAGGER_CAP) * STAGGER_STEP_MS)}
              style={{ marginBottom: 12 }}
            >
              <MineCaseCard case={c} onPress={openCase} onManage={onManage} />
            </Animated.View>
          ))
        )}
      </ScrollView>

      {/* Manage sheet — post update / resolve, for the case being managed. */}
      {managingCase && currentUser ? (
        <ManageCaseSheet
          case={managingCase}
          volunteerId={currentUser.id}
          onClose={closeManage}
        />
      ) : null}
    </SafeAreaView>
  );
}

/** An inviting, in-voice empty state (warm, not a dead-end). */
function EmptyState({ title, body }: { title: string; body: string }): React.JSX.Element {
  return (
    <View className="items-center px-6" style={{ paddingTop: 48 }}>
      <Text variant="title" className="text-center">
        {title}
      </Text>
      <Text variant="body" tone="secondary" className="mt-2 text-center" style={{ maxWidth: 300 }}>
        {body}
      </Text>
    </View>
  );
}
