/**
 * Profile — the reporter/volunteer's quiet home surface (Phase 8).
 *
 * A calm ledger of who you are and what you've done: identity (name + mono id,
 * edit inline via a small sheet), light impact stats (Bricolage numbers, quiet
 * labels — no gamification), the volunteer role toggle (with one warm line when
 * it flips on, and a link to the dashboard once you're a volunteer), your
 * activity links, honest mock notification settings, and a demo "replay
 * onboarding" affordance.
 *
 * Live: `useProfile` streams the current user (subscribeCurrentUser), so
 * resolving a case elsewhere bumps the impact numbers here, and turning the role
 * on from the dashboard reflects immediately.
 *
 * Colour discipline (CLAUDE.md): a deliberately quiet screen — no marigold
 * (profile is not where the boldness is spent). The volunteer toggle uses indigo
 * (volunteer identity). Status colours never appear decoratively. The verified
 * badge, when present, is the one neem touch (healing/trust).
 *
 * Motion (named — animation-vocabulary):
 *  - **Number ticker**: impact values count up once on mount (ImpactStat),
 *    reduced-motion gated.
 *  - **Toggle slide**: the volunteer + settings switches slide their knob
 *    (Toggle primitive, micro, reduced-motion snaps).
 *  - **Confirm reveal** (fade): the "you're on the volunteer list" line
 *    cross-fades in when the role turns on (FadeIn, honours reduced motion).
 *  - **Press feedback**: rows + buttons carry the shared 0.97 tap.
 */

import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { OfflineNotice, Text, Toggle } from "@/ui";
import { colors, fonts, inkAlpha, radius } from "@/ui/tokens";
import { dockClearance } from "@/ui/tabDock";
import { strings } from "@/lib/strings";
import { useOnline } from "@/lib/connectivity";
import { useRepository } from "@/data";
import { EditNameSheet, ImpactStat, useProfile } from "@/features/profile";
import { useOnboarding } from "@/features/onboarding";

export default function ProfileScreen(): React.JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const repo = useRepository();
  const online = useOnline();
  const { replay } = useOnboarding();
  const { user, loading, error, retry } = useProfile();

  const [editing, setEditing] = useState(false);
  /** Show the warm confirmation line after the role flips on this session. */
  const [justOptedIn, setJustOptedIn] = useState(false);
  const [roleError, setRoleError] = useState(false);
  const [roleWorking, setRoleWorking] = useState(false);

  // Local, honest mock notification switches (state only — no backend yet).
  const [notifUpdates, setNotifUpdates] = useState(true);
  const [notifSos, setNotifSos] = useState(true);
  const [notifFeed, setNotifFeed] = useState(false);

  const toggleVolunteer = useCallback(
    async (next: boolean) => {
      setRoleWorking(true);
      setRoleError(false);
      try {
        await repo.updateCurrentUser({ isVolunteer: next });
        setJustOptedIn(next); // only celebrate turning it ON
      } catch {
        setRoleError(true);
      } finally {
        setRoleWorking(false);
      }
    },
    [repo],
  );

  const replayOnboarding = useCallback(() => {
    replay();
    router.replace("/onboarding");
  }, [replay, router]);

  // ── Loading. ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <SafeAreaView edges={["top"]} className="flex-1 bg-whitewash">
        <Header />
        {!online ? <OfflineNotice className="mx-5 mb-1" /> : null}
        <Centered>
          <ActivityIndicator color={colors.indigo} />
          <Text variant="body" tone="secondary" className="mt-3">
            {strings.profile.loading}
          </Text>
        </Centered>
      </SafeAreaView>
    );
  }

  // ── Error. ────────────────────────────────────────────────────────────────
  if (error || !user) {
    return (
      <SafeAreaView edges={["top"]} className="flex-1 bg-whitewash">
        <Header />
        {!online ? <OfflineNotice className="mx-5 mb-1" /> : null}
        <Centered>
          <Text variant="section" className="text-center">
            {strings.profile.errorTitle}
          </Text>
          <Text variant="secondary" tone="secondary" className="mt-1 text-center">
            {strings.profile.errorBody}
          </Text>
          <Pressable accessibilityRole="button" onPress={retry} hitSlop={10} className="mt-4">
            <Text variant="caption" tone="indigo">
              {strings.profile.retry}
            </Text>
          </Pressable>
        </Centered>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-whitewash">
      <ScrollView
        contentContainerStyle={{ paddingBottom: dockClearance(insets.bottom) + 32 }}
        showsVerticalScrollIndicator={false}
      >
        {!online ? <OfflineNotice className="mx-5 mt-4" /> : null}

        {/* ── Identity ─────────────────────────────────────────────────────── */}
        <View className="px-5 pt-4">
          <View className="flex-row items-start justify-between">
            <View className="flex-1 mr-3">
              <Text variant="display" numberOfLines={1}>
                {user.name}
              </Text>
              <Text variant="mono" tone="secondary" className="mt-1">
                {user.phone}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.profile.editName}
              onPress={() => setEditing(true)}
              hitSlop={8}
              className="py-1"
              style={{
                borderRadius: radius.pill,
                borderWidth: 1,
                borderColor: inkAlpha.border,
                paddingHorizontal: 14,
                paddingVertical: 8,
              }}
            >
              <Text variant="caption" tone="indigo">
                {strings.profile.editName}
              </Text>
            </Pressable>
          </View>
          {user.isVolunteer && user.volunteerVerified ? (
            <View className="flex-row items-center mt-3">
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  marginRight: 6,
                  backgroundColor: colors.neem,
                }}
              />
              <Text variant="caption" tone="neem">
                {strings.profile.volunteerVerified}
              </Text>
            </View>
          ) : null}
        </View>

        {/* ── Impact ───────────────────────────────────────────────────────── */}
        <Section heading={strings.impact.heading}>
          <View className="flex-row" style={{ gap: 28 }}>
            <ImpactStat value={user.impact.reportsMade} label={strings.impact.reportsMade} />
            <ImpactStat value={user.impact.animalsHelped} label={strings.impact.animalsHelped} />
            <ImpactStat value={user.impact.casesResolved} label={strings.impact.casesResolved} />
          </View>
        </Section>

        {/* ── Volunteer role ───────────────────────────────────────────────── */}
        <Section heading={strings.profile.volunteerRole}>
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-4">
              <Text variant="body">
                {user.isVolunteer
                  ? strings.profile.volunteerRoleOn
                  : strings.profile.volunteerRoleOff}
              </Text>
            </View>
            <Toggle
              value={user.isVolunteer}
              onChange={(v) => void toggleVolunteer(v)}
              accessibilityLabel={strings.profile.volunteerRole}
            />
          </View>

          {roleError ? (
            <Text variant="caption" tone="sos" className="mt-3">
              {strings.profile.roleError}
            </Text>
          ) : justOptedIn && user.isVolunteer ? (
            <Animated.View entering={FadeIn.duration(250)} className="mt-3">
              <Text variant="secondary" tone="neem">
                {strings.profile.volunteerTurnedOn}
              </Text>
            </Animated.View>
          ) : null}

          {user.isVolunteer ? (
            <LinkRow
              label={strings.profile.openDashboard}
              onPress={() => router.push("/volunteer")}
              disabled={roleWorking}
            />
          ) : null}
        </Section>

        {/* ── Your activity ────────────────────────────────────────────────── */}
        <Section heading={strings.profile.linksHeading}>
          <LinkRow
            label={strings.profile.myReports}
            onPress={() => router.push("/(tabs)/my-reports")}
          />
        </Section>

        {/* ── Notifications (mock switches) ────────────────────────────────── */}
        <Section heading={strings.profile.settingsHeading}>
          <SettingSwitch
            label={strings.profile.notifyUpdates}
            hint={strings.profile.notifyUpdatesHint}
            value={notifUpdates}
            onChange={setNotifUpdates}
          />
          <SettingSwitch
            label={strings.profile.notifySos}
            hint={strings.profile.notifySosHint}
            value={notifSos}
            onChange={setNotifSos}
          />
          <SettingSwitch
            label={strings.profile.notifyFeed}
            hint={strings.profile.notifyFeedHint}
            value={notifFeed}
            onChange={setNotifFeed}
          />
          <Text variant="caption" tone="muted" className="mt-2">
            {strings.profile.settingsNote}
          </Text>
        </Section>

        {/* ── Replay onboarding (dev/demo) ─────────────────────────────────── */}
        <Section heading={undefined}>
          <LinkRow
            label={strings.profile.replayOnboarding}
            hint={strings.profile.replayHint}
            onPress={replayOnboarding}
          />
        </Section>
      </ScrollView>

      {editing ? (
        <EditNameSheet initialName={user.name} onClose={() => setEditing(false)} />
      ) : null}
    </SafeAreaView>
  );
}

/* ─── Building blocks ───────────────────────────────────────────────────── */

function Header(): React.JSX.Element {
  return (
    <View className="px-5 pt-4 pb-2">
      <Text variant="display">{strings.profile.title}</Text>
    </View>
  );
}

function Centered({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <View className="flex-1 items-center justify-center px-8">{children}</View>;
}

/** A titled section with a hairline top divider — the ledger's grouping. */
function Section({
  heading,
  children,
}: {
  heading: string | undefined;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <View
      className="px-5 pt-6 mt-6"
      style={{ borderTopWidth: 1, borderTopColor: inkAlpha.border }}
    >
      {heading ? (
        <Text
          variant="caption"
          tone="muted"
          className="uppercase mb-4"
          style={{ letterSpacing: 0.6 }}
        >
          {heading}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

/** A tappable navigation/action row with the shared press feel and a chevron. */
function LinkRow({
  label,
  hint,
  onPress,
  disabled = false,
}: {
  label: string;
  hint?: string;
  onPress: () => void;
  disabled?: boolean;
}): React.JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="flex-row items-center justify-between mt-3"
      style={({ pressed }) => ({
        opacity: disabled ? 0.5 : pressed ? 0.6 : 1,
        paddingVertical: 4,
      })}
    >
      <View className="flex-1 mr-3">
        <Text variant="body" tone="indigo" style={{ fontFamily: fonts.bodyMedium }}>
          {label}
        </Text>
        {hint ? (
          <Text variant="caption" tone="muted" className="mt-0.5">
            {hint}
          </Text>
        ) : null}
      </View>
      <Text variant="body" tone="muted">
        ›
      </Text>
    </Pressable>
  );
}

/** A labelled mock notification switch — label + hint on the left, Toggle right. */
function SettingSwitch({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: boolean;
  onChange: (v: boolean) => void;
}): React.JSX.Element {
  return (
    <View className="flex-row items-center justify-between mb-4">
      <View className="flex-1 mr-4">
        <Text variant="body">{label}</Text>
        <Text variant="caption" tone="muted" className="mt-0.5">
          {hint}
        </Text>
      </View>
      <Toggle value={value} onChange={onChange} accessibilityLabel={label} />
    </View>
  );
}
