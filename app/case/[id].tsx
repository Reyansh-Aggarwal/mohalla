/**
 * Case detail — the full case.
 *
 * Media leads (a swipeable gallery), then the essentials: category + SOS badge,
 * the mono case id + timestamp, description, the animated **status timeline**
 * (the centerpiece — sweeps to the current status on mount and re-sweeps on a
 * live status change), where it is, who reported it, who's on it, and the
 * volunteer's resolution photo once resolved.
 *
 * The one marigold action on the page is the **thank** button — shown only when
 * the case is resolved, the current user is the reporter, and they haven't
 * thanked yet. Everything else stays quiet (CLAUDE.md: marigold is spent, not
 * sprayed).
 *
 * States: loading (calm spinner line), not-found (the id resolved to nothing),
 * and error (a real fetch failure, retryable) — each in the branded voice.
 */

import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";

import { Button, OfflineNotice, StatusBadge, Text } from "@/ui";
import { colors, fonts } from "@/ui/tokens";
import { strings } from "@/lib/strings";
import { useOnline } from "@/lib/connectivity";
import { absoluteDateTime, formatCoords } from "@/lib/time";
import {
  MediaGallery,
  PersonCard,
  StatusTimeline,
  ThankAction,
  useCaseDetail,
} from "@/features/case";
import { displayStatus } from "@/features/map";
import { ManageCaseSheet } from "@/features/volunteer";

export default function CaseDetailScreen(): React.JSX.Element {
  const router = useRouter();
  const online = useOnline();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();

  const {
    case: c,
    volunteer,
    reporter,
    currentUser,
    loading,
    error,
    notFound,
    retry,
    applyLocal,
  } = useCaseDetail(id);

  /** Whether the volunteer manage sheet (post update / resolve) is open. */
  const [managing, setManaging] = useState(false);

  const onBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }, [router]);

  // ── Loading / not-found / error ─────────────────────────────────────────
  if (loading) {
    return (
      <Frame onBack={onBack}>
        <View className="flex-1 items-center justify-center px-8">
          <ActivityIndicator color={colors.indigo} />
          <Text variant="body" tone="secondary" className="mt-3">
            {strings.caseDetail.loading}
          </Text>
        </View>
      </Frame>
    );
  }

  if (notFound || !c) {
    return (
      <Frame onBack={onBack}>
        <View className="flex-1 items-center justify-center px-8">
          <Text variant="title" className="text-center">
            {strings.caseDetail.notFoundTitle}
          </Text>
          <Text variant="body" tone="secondary" className="mt-2 text-center">
            {strings.caseDetail.notFoundBody}
          </Text>
          <View className="mt-6 w-full">
            <Button
              label={strings.caseDetail.goBack}
              variant="secondary"
              onPress={onBack}
            />
          </View>
        </View>
      </Frame>
    );
  }

  if (error) {
    return (
      <Frame onBack={onBack}>
        <View className="flex-1 items-center justify-center px-8">
          <Text variant="title" className="text-center">
            {strings.caseDetail.errorTitle}
          </Text>
          <Text variant="body" tone="secondary" className="mt-2 text-center">
            {strings.caseDetail.errorBody}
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
        </View>
      </Frame>
    );
  }

  const status = displayStatus(c);
  const isResolved = c.status === "resolved";
  const isReporter =
    !c.anonymous && currentUser !== null && c.reporterId === currentUser.id;
  const canThank = isResolved && isReporter && volunteer !== null;

  // Volunteer actions: only the volunteer who claimed this open case may manage
  // it (post an update / resolve with proof) from here.
  const isAssignedVolunteer =
    currentUser !== null && c.claimedBy === currentUser.id;
  const canManage = isAssignedVolunteer && !isResolved;

  const reporterSupporting = c.anonymous
    ? strings.caseDetail.anonymousReporter
    : reporter
      ? reporter.phone
      : strings.timeline.reportedBy("…");

  const volunteerSupporting = volunteer
    ? volunteer.volunteerVerified
      ? strings.caseDetail.volunteerVerified
      : strings.caseDetail.volunteerUnverified
    : strings.caseDetail.unclaimed;

  return (
    <Frame onBack={onBack} media>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Media gallery (full-bleed, leads the page). ────────────────── */}
        <MediaGallery media={c.media} category={c.category} width={width} />

        <View className="px-5 pt-5">
          {!online ? <OfflineNotice className="mb-4" /> : null}

          {/* Category + SOS badge + status. */}
          <View className="flex-row items-center">
            <Text variant="title" className="flex-1 mr-3">
              {strings.category[c.category].label}
            </Text>
            {c.sos && !isResolved ? (
              <View
                style={{ backgroundColor: colors.sos, borderRadius: 9999 }}
                className="px-2.5 py-1 mr-2"
              >
                <Text variant="caption" tone="onColor">
                  {strings.sos.badge}
                </Text>
              </View>
            ) : null}
            <StatusBadge status={status} />
          </View>

          {/* Mono id + created time. */}
          <View className="flex-row items-center mt-2">
            <Text variant="mono" tone="secondary">
              {c.id}
            </Text>
            <Text variant="mono" tone="muted" className="mx-2">
              ·
            </Text>
            <Text variant="mono" tone="muted">
              {absoluteDateTime(c.createdAt)}
            </Text>
          </View>

          {/* ── What was reported ─────────────────────────────────────────── */}
          {c.description.trim().length > 0 ? (
            <Section heading={strings.caseDetail.aboutHeading}>
              <Text variant="body" tone="ink">
                {c.description.trim()}
              </Text>
            </Section>
          ) : null}

          {/* ── Status timeline (centerpiece) ─────────────────────────────── */}
          <Section heading={strings.caseDetail.timelineHeading}>
            <StatusTimeline case={c} />
          </Section>

          {/* ── Where ─────────────────────────────────────────────────────── */}
          <Section heading={strings.caseDetail.locationHeading}>
            {c.location.address ? (
              <Text variant="body" tone="ink">
                {c.location.address}
              </Text>
            ) : null}
            <Text
              variant="mono"
              tone="muted"
              className={c.location.address ? "mt-1" : ""}
            >
              {formatCoords(c.location.lat, c.location.lng)}
            </Text>
          </Section>

          {/* ── Reported by ───────────────────────────────────────────────── */}
          <Section heading={strings.caseDetail.reporterHeading}>
            <PersonCard
              user={c.anonymous ? null : reporter}
              supporting={reporterSupporting}
              placeholderName={strings.caseDetail.anonymousReporter}
            />
          </Section>

          {/* ── On the case (volunteer) ───────────────────────────────────── */}
          <Section heading={strings.caseDetail.volunteerHeading}>
            {volunteer ? (
              <PersonCard
                user={volunteer}
                supporting={volunteerSupporting}
                volunteer
              />
            ) : (
              <Text variant="body" tone="secondary">
                {strings.caseDetail.unclaimed}
              </Text>
            )}
          </Section>

          {/* ── Resolution proof (when resolved with a photo) ─────────────── */}
          {isResolved && c.resolutionProofUri ? (
            <Section heading={strings.caseDetail.proofHeading}>
              <View
                style={{
                  borderRadius: 16,
                  overflow: "hidden",
                  borderWidth: 1,
                  borderColor: "rgba(31,36,55,0.08)",
                }}
              >
                <MediaGallery
                  media={[{ kind: "photo", uri: c.resolutionProofUri }]}
                  category={c.category}
                  width={width - 40}
                />
              </View>
              <Text variant="secondary" tone="muted" className="mt-2">
                {strings.caseDetail.proofCaption}
              </Text>
            </Section>
          ) : null}

          {/* ── Volunteer manage action — the assigned volunteer, open case. ── */}
          {canManage ? (
            <View className="mt-6">
              <Text
                variant="caption"
                tone="muted"
                className="mb-2 uppercase"
                style={{ letterSpacing: 0.6 }}
              >
                {strings.volunteer.yourCaseHeading}
              </Text>
              <Button
                label={strings.volunteer.manage}
                onPress={() => setManaging(true)}
              />
            </View>
          ) : null}

          {/* ── Thank action — the one marigold action, when eligible. ────── */}
          {canThank && volunteer ? (
            <View className="mt-6">
              <ThankAction
                caseId={c.id}
                volunteerName={volunteer.name}
                alreadyThanked={c.thanked}
                onThanked={() => applyLocal({ ...c, thanked: true })}
              />
            </View>
          ) : isResolved && isReporter && c.thanked && volunteer ? (
            // Already thanked (loaded that way): show the settled line, no CTA.
            <View className="mt-6">
              <Text
                variant="body"
                tone="ink"
                style={{ fontFamily: fonts.bodyMedium }}
              >
                {strings.thanks.thankedLine(volunteer.name)}
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Manage sheet — post update / resolve, for the assigned volunteer. */}
      {managing && currentUser && canManage ? (
        <ManageCaseSheet
          case={c}
          volunteerId={currentUser.id}
          onClose={() => setManaging(false)}
        />
      ) : null}
    </Frame>
  );
}

/** Section block: a caption-cased heading + its content, spaced on the 4pt
 *  scale. Keeps the detail page's rhythm consistent. */
function Section({
  heading,
  children,
}: {
  heading: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <View className="mt-6">
      <Text
        variant="caption"
        tone="muted"
        className="mb-2 uppercase"
        style={{ letterSpacing: 0.6 }}
      >
        {heading}
      </Text>
      {children}
    </View>
  );
}

/** The screen frame: whitewash surface, a minimal back header. When `media` is
 *  set the header floats over the full-bleed gallery (transparent), otherwise
 *  it sits on the surface for the state screens. */
function Frame({
  children,
  onBack,
  media = false,
}: {
  children: React.ReactNode;
  onBack: () => void;
  media?: boolean;
}): React.JSX.Element {
  return (
    <SafeAreaView
      edges={media ? [] : ["top", "bottom"]}
      className="flex-1 bg-whitewash"
    >
      <View
        style={
          media
            ? { position: "absolute", top: 0, left: 0, right: 0, zIndex: 10 }
            : undefined
        }
      >
        <SafeAreaView edges={media ? ["top"] : []} pointerEvents="box-none">
          <View className="px-4 pt-2 pb-2">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.caseDetail.back}
              onPress={onBack}
              hitSlop={12}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: media ? colors.whitewash : "transparent",
                borderWidth: media ? 1 : 0,
                borderColor: "rgba(31,36,55,0.08)",
              }}
            >
              <BackChevron />
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
      {children}
    </SafeAreaView>
  );
}

function BackChevron(): React.JSX.Element {
  return (
    <View
      style={{
        width: 10,
        height: 10,
        borderLeftWidth: 2,
        borderBottomWidth: 2,
        borderColor: colors.ink,
        transform: [{ rotate: "45deg" }],
        marginLeft: 3,
      }}
    />
  );
}
