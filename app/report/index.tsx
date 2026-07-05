/**
 * Report — the multi-step report flow, as one continuous modal.
 *
 * The steps (media → category → location → details) live as internal state, not
 * nested routes, so the whole flow reads as one gesture with direction-aware
 * transitions between steps (StepShell). Before submit we run the dedup check
 * (findNearbyCases); if there are nearby open cases we surface the DedupPanel so
 * the reporter can view the existing report or proceed anyway. On submit we
 * create the case and play the confirmation, then dismiss to the map — where the
 * pin-drop signature fires automatically (useMapCases detects the new case id).
 *
 * Every data-backed step ships its own loading/error state: the media step
 * handles permission denials, the location step handles fetch failure with a
 * manual fallback, and submit surfaces an in-voice error with retry.
 */

import { useCallback, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { Button, Text } from "@/ui";
import { strings } from "@/lib/strings";
import {
  useRepository,
  type Case,
  type Category,
  type GeoLocation,
  type MediaAsset,
  type NewCaseInput,
} from "@/data";
import {
  CategoryStep,
  DedupPanel,
  DetailsStep,
  LocationStep,
  MediaStep,
  ReportConfirmation,
  REPORT_STEPS,
  StepHeader,
  StepShell,
  emptyDraft,
  useLocationFetch,
  type ReportStep,
} from "@/features/report";

export default function ReportScreen(): React.JSX.Element {
  const router = useRouter();
  const repo = useRepository();

  const [draft, setDraft] = useState(emptyDraft);
  const [stepIndex, setStepIndex] = useState(0);
  // Direction the last move went (drives the slide direction). +1 fwd, −1 back.
  const [direction, setDirection] = useState<1 | -1>(1);

  // Location auto-fetches on mount so it's ready by the time we reach that step.
  const location = useLocationFetch();

  const [checking, setChecking] = useState(false);
  const [dedupMatches, setDedupMatches] = useState<Case[] | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const [created, setCreated] = useState<Case | null>(null);

  const step: ReportStep = REPORT_STEPS[stepIndex] ?? "media";
  const total = REPORT_STEPS.length;

  // The location the flow uses: the user's edited/dragged coordinate once they
  // reach the location step, else the live fetch.
  const effectiveLocation: GeoLocation = draft.location ?? location.location;

  // Gate the primary action per step so a submitted draft is always complete.
  const canAdvance = useMemo(() => {
    switch (step) {
      case "media":
        return draft.media.length > 0;
      case "category":
        return draft.category !== null;
      case "location":
        return true; // always have a coordinate (fetched or fallback)
      case "details":
        return true; // description optional, anonymous has a default
    }
  }, [step, draft.media.length, draft.category]);

  const goToStep = useCallback((next: number, dir: 1 | -1) => {
    setDirection(dir);
    setStepIndex(next);
  }, []);

  const onBack = useCallback(() => {
    if (stepIndex === 0) return;
    goToStep(stepIndex - 1, -1);
  }, [stepIndex, goToStep]);

  const onClose = useCallback(() => {
    router.back();
  }, [router]);

  // ── Draft setters ────────────────────────────────────────────────────────
  const setMedia = useCallback(
    (media: MediaAsset[]) => setDraft((d) => ({ ...d, media })),
    [],
  );
  const setCategory = useCallback(
    (category: Category) => setDraft((d) => ({ ...d, category })),
    [],
  );
  const setLocation = useCallback(
    (loc: GeoLocation) => setDraft((d) => ({ ...d, location: loc })),
    [],
  );
  const setDescription = useCallback(
    (description: string) => setDraft((d) => ({ ...d, description })),
    [],
  );
  const setAnonymous = useCallback(
    (anonymous: boolean) => setDraft((d) => ({ ...d, anonymous })),
    [],
  );

  // ── Submit + dedup ─────────────────────────────────────────────────────────
  const createNow = useCallback(async () => {
    setDedupMatches(null);
    setSubmitting(true);
    setSubmitError(false);
    try {
      const reporter = draft.anonymous ? null : (await repo.getCurrentUser()).id;
      const input: NewCaseInput = {
        category: draft.category ?? "injured", // gated: category is set by here
        sos: false,
        media: draft.media,
        location: effectiveLocation,
        description: draft.description.trim(),
        anonymous: draft.anonymous,
        reporterId: reporter,
      };
      const c = await repo.createCase(input);
      setCreated(c);
    } catch {
      setSubmitError(true);
    } finally {
      setSubmitting(false);
    }
  }, [repo, draft, effectiveLocation]);

  const onPrimary = useCallback(async () => {
    if (step !== "details") {
      // Advance to the next step.
      if (canAdvance) goToStep(stepIndex + 1, 1);
      return;
    }
    // Final step → run dedup, then submit (or surface matches).
    setChecking(true);
    try {
      const matches = await repo.findNearbyCases(effectiveLocation);
      if (matches.length > 0) {
        setDedupMatches(matches);
        return;
      }
      await createNow();
    } catch {
      // A dedup failure shouldn't trap the report — proceed to submit.
      await createNow();
    } finally {
      setChecking(false);
    }
  }, [step, canAdvance, stepIndex, goToStep, repo, effectiveLocation, createNow]);

  // ── Confirmation → map handoff ─────────────────────────────────────────────
  const onConfirmed = useCallback(() => {
    // Dismiss the modal back to the map tab. useMapCases has been live on the
    // cases subscription the whole time (the tabs screen stays mounted under the
    // modal), so it already saw the new case id and will drop its pin as we
    // land — the confirmation and the pin-drop read as one continuous event.
    router.back();
  }, [router]);

  // The confirmation takes over the whole modal once the case exists.
  if (created) {
    return (
      <SafeAreaView className="flex-1 bg-whitewash" edges={["top", "bottom"]}>
        <ReportConfirmation caseId={created.id} onSettled={onConfirmed} />
      </SafeAreaView>
    );
  }

  const primaryLabel =
    step === "details" ? strings.report.submit : strings.report.next;
  const primaryBusy = submitting || checking;

  return (
    <SafeAreaView className="flex-1 bg-whitewash" edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <StepHeader
          index={stepIndex + 1}
          total={total}
          label={strings.report.steps[step]}
          canGoBack={stepIndex > 0}
          onBack={onBack}
          onClose={onClose}
        />

        {/* The active step, wrapped in the direction-aware transition. */}
        <View className="flex-1">
          <StepShell stepKey={step} direction={direction}>
            <ScrollView
              contentContainerStyle={{ padding: 20, flexGrow: 1 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {step === "media" ? (
                <MediaStep media={draft.media} onChange={setMedia} />
              ) : step === "category" ? (
                <CategoryStep value={draft.category} onChange={setCategory} />
              ) : step === "location" ? (
                <LocationStep
                  location={effectiveLocation}
                  phase={location.phase}
                  onChange={setLocation}
                  onRetry={location.retry}
                />
              ) : (
                <DetailsStep
                  description={draft.description}
                  anonymous={draft.anonymous}
                  onChangeDescription={setDescription}
                  onChangeAnonymous={setAnonymous}
                />
              )}
            </ScrollView>
          </StepShell>
        </View>

        {/* Sticky primary action — one marigold CTA per screen. */}
        <View className="px-5 pb-2 pt-2">
          {submitError ? (
            <Text variant="secondary" tone="sos" className="mb-3 text-center">
              {strings.report.submitError}
            </Text>
          ) : null}
          <Button
            label={primaryBusy ? strings.report.submittingLabel : primaryLabel}
            onPress={() => void onPrimary()}
            disabled={!canAdvance || primaryBusy}
          />
        </View>
      </KeyboardAvoidingView>

      {/* Dedup panel overlays the flow when there are nearby matches. */}
      {dedupMatches ? (
        <DedupPanel
          matches={dedupMatches}
          from={effectiveLocation}
          onReportAnyway={() => void createNow()}
          onAbandon={() => setDedupMatches(null)}
          onViewCase={(id) => {
            setDedupMatches(null);
            router.push(`/case/${id}`);
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}
