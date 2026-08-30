/**
 * Onboarding — the first-run flow: role framing → optional volunteer opt-in →
 * permission priming → the map.
 *
 * One continuous surface (like the report flow): the three steps live as internal
 * state, not nested routes, so the whole thing reads as one gesture with the
 * shared direction-aware transition between steps (StepShell). Everything is on
 * quiet whitewash — no cards — so each step is a single held moment: a Bricolage
 * headline, one body line, and one marigold CTA. A "skip" path is present from
 * the first step and jumps straight to the map.
 *
 * Gating: `useOnboarding` (in-memory session) decides whether the root layout
 * sends a cold start here; finishing or skipping calls `complete()` and the
 * layout lets the tabs through. No AsyncStorage, no new dependency.
 *
 * Motion (named — animation-vocabulary):
 *  - **Step slide** (direction-aware transition): each step slides in from the
 *    right going forward, from the left going back — reused StepShell (250ms,
 *    ease-out entrances, quick fade exit). Reduced motion → plain fade.
 *  - **Press feedback**: the Button primitive's shared 0.97 tap.
 *  - **Progress dots** (continuity transition): the active marker travels.
 */

import { useCallback, useEffect, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";

import { Button, Text } from "@/ui";
import {
  colors,
  motion,
  whitewashAlpha,
} from "@/ui/tokens";
import { strings } from "@/lib/strings";
import { useRepository } from "@/data";
import {
  ProgressDots,
  useOnboarding,
} from "@/features/onboarding";
import { StepShell } from "@/features/report";

/** The ordered steps. */
const STEPS = ["welcome", "volunteer", "permissions"] as const;
type Step = (typeof STEPS)[number];

export default function OnboardingScreen(): React.JSX.Element {
  const router = useRouter();
  const repo = useRepository();
  const { complete } = useOnboarding();

  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);

  const [optingIn, setOptingIn] = useState(false);
  const [optError, setOptError] = useState(false);

  const step: Step = STEPS[stepIndex] ?? "welcome";
  /** Step 0 is the indigo "door" — a dark full-bleed surface, unlike the rest. */
  const onWelcome = step === "welcome";

  const goToStep = useCallback((next: number, dir: 1 | -1) => {
    setDirection(dir);
    setStepIndex(next);
  }, []);

  const advance = useCallback(() => {
    if (stepIndex < STEPS.length - 1) goToStep(stepIndex + 1, 1);
  }, [stepIndex, goToStep]);

  const onBack = useCallback(() => {
    if (stepIndex === 0) return;
    Keyboard.dismiss();
    goToStep(stepIndex - 1, -1);
  }, [stepIndex, goToStep]);

  /** Land on the map — flip the gate, then replace so back doesn't return here. */
  const finish = useCallback(() => {
    Keyboard.dismiss();
    complete();
    router.replace("/(tabs)");
  }, [complete, router]);

  // ── Volunteer opt-in ───────────────────────────────────────────────────────
  const optIn = useCallback(async () => {
    setOptingIn(true);
    setOptError(false);
    try {
      await repo.updateCurrentUser({ isVolunteer: true });
      advance();
    } catch {
      setOptError(true);
    } finally {
      setOptingIn(false);
    }
  }, [repo, advance]);

  return (
    // Root stays whitewash. The indigo backdrop is a separate full-bleed layer
    // that crossfades in only on the welcome step (see IndigoBackdrop), so it
    // paints the safe areas and header/footer too — no white seams at the edges
    // — and dissolves to reveal whitewash as you step through.
    <View className="flex-1 bg-whitewash">
      {/* Light glyphs over the indigo door; dark on the whitewash steps. */}
      <StatusBar style={onWelcome ? "light" : "dark"} />
      <IndigoBackdrop visible={onWelcome} />
      <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          {/* Header: progress dots + a quiet back on later steps. */}
          <View className="px-5 pt-2 flex-row items-center justify-between h-11">
            <View style={{ width: 56 }}>
              {stepIndex > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={strings.onboarding.back}
                  onPress={onBack}
                  hitSlop={10}
                  className="h-11 justify-center"
                >
                  <Text variant="caption" tone="secondary">
                    {strings.onboarding.back}
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <ProgressDots total={STEPS.length} index={stepIndex} onDark={onWelcome} />
            <View style={{ width: 56 }} />
          </View>

          {/* The active step, wrapped in the direction-aware transition. */}
          <View className="flex-1">
            <StepShell stepKey={step} direction={direction}>
              <ScrollView
                contentContainerStyle={{ padding: 24, flexGrow: 1 }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {step === "welcome" ? (
                  <WelcomeStep />
                ) : step === "volunteer" ? (
                  <VolunteerStep error={optError} />
                ) : (
                  <PermissionsStep />
                )}
              </ScrollView>
            </StepShell>
          </View>

          {/* Sticky footer: one marigold CTA per step + the skip/secondary path. */}
          <View className="px-6 pb-3 pt-2">
            <StepFooter
              step={step}
              optingIn={optingIn}
              onWelcome={advance}
              onOptIn={() => void optIn()}
              onVolunteerSkip={advance}
              onPermissions={finish}
              onSkipAll={finish}
            />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

/**
 * The indigo "door" surface for the welcome step — a full-bleed layer behind the
 * whole screen (safe areas included), so step 0 reads as one solid indigo wall
 * with no white seams.
 *
 * Motion (named — animation-vocabulary): a **crossfade**. It fades in on the
 * welcome step and out as you leave, so the surface change never flashes — under
 * the StepShell's direction-aware slide, the two together read as stepping
 * through the door into the bright interior. Opacity only (GPU); reduced motion
 * snaps, matching the app's other reduced-motion gates.
 */
function IndigoBackdrop({ visible }: { visible: boolean }): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    const target = visible ? 1 : 0;
    opacity.value = reduceMotion
      ? target
      : withTiming(target, {
          duration: motion.duration.standard,
          easing: Easing.bezier(...motion.easeOut),
        });
  }, [visible, reduceMotion, opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: colors.indigo },
        style,
      ]}
    />
  );
}

/* ─── Steps ─────────────────────────────────────────────────────────────── */

function StepHeading({ title, body }: { title: string; body: string }): React.JSX.Element {
  return (
    <View className="mt-6">
      <Text variant="display">{title}</Text>
      <Text variant="body" tone="secondary" className="mt-3" style={{ maxWidth: 340 }}>
        {body}
      </Text>
    </View>
  );
}

function WelcomeStep(): React.JSX.Element {
  const c = strings.onboarding.welcome;
  return (
    <View className="flex-1 justify-center">
      {/* Quiet ornament: the arched frame of an old mohalla doorway, hairline
          whitewash behind the words — the one decorative note, earning its
          place by making the "indigo door" literal. */}
      <DoorArch />
      <Text
        variant="caption"
        tone="onColor"
        className="uppercase"
        style={{ letterSpacing: 1, opacity: 0.7 }}
      >
        {c.kicker}
      </Text>
      <Text variant="display" tone="onColor" className="mt-3" style={{ maxWidth: 340 }}>
        {c.title}
      </Text>
      <Text
        variant="body"
        tone="onColor"
        className="mt-4"
        style={{ maxWidth: 340, opacity: 0.78 }}
      >
        {c.body}
      </Text>
    </View>
  );
}

/** The doorway arch behind the welcome headline — a 2px whitewash hairline,
 *  rounded top, open at the bottom (a frame you walk through). Decorative only. */
function DoorArch(): React.JSX.Element {
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      className="items-center justify-center"
    >
      <View
        style={{
          width: 232,
          height: 380,
          borderWidth: 2,
          borderBottomWidth: 0,
          borderColor: whitewashAlpha.hairline,
          borderTopLeftRadius: 116,
          borderTopRightRadius: 116,
        }}
      />
    </View>
  );
}

function VolunteerStep({ error }: { error: boolean }): React.JSX.Element {
  const c = strings.onboarding.volunteer;
  return (
    <View>
      <StepHeading title={c.title} body={c.body} />
      {error ? (
        <Text variant="secondary" tone="sos" className="mt-6">
          {strings.profile.roleError}
        </Text>
      ) : null}
    </View>
  );
}

function PermissionsStep(): React.JSX.Element {
  const c = strings.onboarding.permissions;
  return (
    <View>
      <StepHeading title={c.title} body={c.body} />
      <View className="mt-8" style={{ gap: 16 }}>
        <PrimeRow title={c.locationTitle} body={c.locationBody} />
        <PrimeRow title={c.cameraTitle} body={c.cameraBody} />
      </View>
    </View>
  );
}

/** A single permission-priming row — a quiet indigo dot, a title, a line. */
function PrimeRow({ title, body }: { title: string; body: string }): React.JSX.Element {
  return (
    <View className="flex-row" style={{ gap: 12 }}>
      <View
        style={{
          width: 10,
          height: 10,
          borderRadius: 5,
          marginTop: 5,
          backgroundColor: colors.indigo,
        }}
      />
      <View className="flex-1">
        <Text variant="section">{title}</Text>
        <Text variant="secondary" tone="secondary" className="mt-1">
          {body}
        </Text>
      </View>
    </View>
  );
}

/* ─── Footer: the per-step primary + secondary actions ───────────────────── */

function StepFooter({
  step,
  optingIn,
  onWelcome,
  onOptIn,
  onVolunteerSkip,
  onPermissions,
  onSkipAll,
}: {
  step: Step;
  optingIn: boolean;
  onWelcome: () => void;
  onOptIn: () => void;
  onVolunteerSkip: () => void;
  onPermissions: () => void;
  onSkipAll: () => void;
}): React.JSX.Element {
  const o = strings.onboarding;

  switch (step) {
    case "welcome":
      return (
        <>
          <Button label={o.welcome.cta} onPress={onWelcome} />
          <SkipLink label={o.skip} onPress={onSkipAll} onDark />
        </>
      );
    case "volunteer":
      return (
        <>
          <Button
            label={optingIn ? o.volunteer.optInWorking : o.volunteer.optIn}
            onPress={onOptIn}
            disabled={optingIn}
          />
          <SkipLink label={o.volunteer.skip} onPress={onVolunteerSkip} />
        </>
      );
    case "permissions":
      return <Button label={o.permissions.cta} onPress={onPermissions} />;
  }
}

/** A quiet secondary path under the primary CTA (skip / maybe later). On the
 *  indigo door it goes whitewash at ~70% — quiet, but legible on the dark wall. */
function SkipLink({
  label,
  onPress,
  onDark = false,
}: {
  label: string;
  onPress: () => void;
  onDark?: boolean;
}): React.JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={10}
      className="items-center mt-3 py-2"
    >
      <Text
        variant="secondary"
        tone={onDark ? "onColor" : "indigo"}
        style={onDark ? { opacity: 0.7 } : undefined}
      >
        {label}
      </Text>
    </Pressable>
  );
}
