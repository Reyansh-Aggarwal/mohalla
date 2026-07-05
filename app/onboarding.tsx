/**
 * Onboarding — the first-run flow: role framing → phone → mock OTP → optional
 * volunteer opt-in → permission priming → the map.
 *
 * One continuous surface (like the report flow): the five steps live as internal
 * state, not nested routes, so the whole thing reads as one gesture with the
 * shared direction-aware transition between steps (StepShell). Everything is on
 * quiet whitewash — no cards — so each step is a single held moment: a Bricolage
 * headline, one body line, and one marigold CTA. A "continue without an account"
 * path is present from the first step and skips straight to the map.
 *
 * Mock auth: the OTP accepts any 6 digits after a brief fake verify delay; a
 * caption says so plainly (demo). On verify, a small indigo scale-in beat
 * (VerifiedBeat) lands before the flow advances.
 *
 * Gating: `useOnboarding` (in-memory session) decides whether the root layout
 * sends a cold start here; finishing or skipping calls `complete()` and the
 * layout lets the tabs through. No AsyncStorage, no new dependency.
 *
 * Motion (named — animation-vocabulary):
 *  - **Step slide** (direction-aware transition): each step slides in from the
 *    right going forward, from the left going back — reused StepShell (250ms,
 *    ease-out entrances, quick fade exit). Reduced motion → plain fade.
 *  - **Verify settle** (scale-in): the OTP confirmation check scales 0.6 → 1 on
 *    the token spring (never from 0). Reduced motion → fade.
 *  - **Press feedback**: the Button primitive's shared 0.97 tap.
 *  - **Progress dots** (continuity transition): the active marker travels.
 */

import { useCallback, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { Button, Text } from "@/ui";
import { colors, fonts, inkAlpha, radius, type as typeScale } from "@/ui/tokens";
import { strings } from "@/lib/strings";
import { useRepository } from "@/data";
import {
  OTP_LENGTH,
  OtpInput,
  ProgressDots,
  VerifiedBeat,
  useOnboarding,
} from "@/features/onboarding";
import { StepShell } from "@/features/report";

/** The ordered steps. `verified` is a transient beat, not a page you page to. */
const STEPS = ["welcome", "phone", "otp", "volunteer", "permissions"] as const;
type Step = (typeof STEPS)[number];

/** Brief fake verify delay so the mock OTP feels like it checked something. */
const VERIFY_DELAY_MS = 650;
const SEND_DELAY_MS = 450;

export default function OnboardingScreen(): React.JSX.Element {
  const router = useRouter();
  const repo = useRepository();
  const { complete } = useOnboarding();

  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);

  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState(false);
  const [sending, setSending] = useState(false);

  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState(false);
  const [verifying, setVerifying] = useState(false);
  /** Show the VerifiedBeat overlay; it advances the flow when done. */
  const [verified, setVerified] = useState(false);

  const [optingIn, setOptingIn] = useState(false);
  const [optError, setOptError] = useState(false);

  const step: Step = STEPS[stepIndex] ?? "welcome";

  const goToStep = useCallback((next: number, dir: 1 | -1) => {
    setDirection(dir);
    setStepIndex(next);
  }, []);

  const advance = useCallback(() => {
    if (stepIndex < STEPS.length - 1) goToStep(stepIndex + 1, 1);
  }, [stepIndex, goToStep]);

  const onBack = useCallback(() => {
    if (stepIndex === 0) return;
    goToStep(stepIndex - 1, -1);
  }, [stepIndex, goToStep]);

  /** Land on the map — flip the gate, then replace so back doesn't return here. */
  const finish = useCallback(() => {
    complete();
    router.replace("/(tabs)");
  }, [complete, router]);

  // ── Phone → send code ──────────────────────────────────────────────────────
  const phoneDigits = phone.replace(/\D/g, "");
  const phoneValid = phoneDigits.length === 10;

  const sendCode = useCallback(() => {
    if (!phoneValid) {
      setPhoneError(true);
      return;
    }
    setPhoneError(false);
    setSending(true);
    // Mock send — a short delay, then move to the OTP step.
    setTimeout(() => {
      setSending(false);
      advance();
    }, SEND_DELAY_MS);
  }, [phoneValid, advance]);

  // ── OTP → verify (mock: any 6 digits) ──────────────────────────────────────
  const otpValid = otp.length === OTP_LENGTH;

  const verify = useCallback(() => {
    if (!otpValid) {
      setOtpError(true);
      return;
    }
    setOtpError(false);
    setVerifying(true);
    // Mock verify — a brief delay, then the confirmation beat.
    setTimeout(() => {
      setVerifying(false);
      setVerified(true);
    }, VERIFY_DELAY_MS);
  }, [otpValid]);

  const onVerifiedDone = useCallback(() => {
    setVerified(false);
    advance();
  }, [advance]);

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

  // Masked number for the OTP body line (last two digits shown).
  const maskedPhone = useMemo(() => {
    if (phoneDigits.length < 4) return phoneDigits;
    return `•••• •• ${phoneDigits.slice(-2)}`;
  }, [phoneDigits]);

  // The confirmation beat takes over the surface once verified.
  if (verified) {
    return (
      <SafeAreaView className="flex-1 bg-whitewash" edges={["top", "bottom"]}>
        <VerifiedBeat onDone={onVerifiedDone} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-whitewash" edges={["top", "bottom"]}>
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
          <ProgressDots total={STEPS.length} index={stepIndex} />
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
              ) : step === "phone" ? (
                <PhoneStep
                  value={phone}
                  onChange={(v) => {
                    setPhone(v);
                    if (phoneError) setPhoneError(false);
                  }}
                  showError={phoneError}
                />
              ) : step === "otp" ? (
                <OtpStep
                  phone={maskedPhone}
                  value={otp}
                  onChange={(v) => {
                    setOtp(v);
                    if (otpError) setOtpError(false);
                  }}
                  onComplete={verify}
                  showError={otpError}
                  onResend={() => setOtp("")}
                />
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
            phoneSending={sending}
            otpVerifying={verifying}
            optingIn={optingIn}
            canSend={phoneValid}
            canVerify={otpValid}
            onWelcome={advance}
            onSend={sendCode}
            onVerify={verify}
            onOptIn={() => void optIn()}
            onVolunteerSkip={advance}
            onPermissions={finish}
            onSkipAll={finish}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
      <Text variant="caption" tone="indigo" className="uppercase" style={{ letterSpacing: 1 }}>
        {c.kicker}
      </Text>
      <Text variant="display" className="mt-3" style={{ maxWidth: 340 }}>
        {c.title}
      </Text>
      <Text variant="body" tone="secondary" className="mt-4" style={{ maxWidth: 340 }}>
        {c.body}
      </Text>
    </View>
  );
}

function PhoneStep({
  value,
  onChange,
  showError,
}: {
  value: string;
  onChange: (v: string) => void;
  showError: boolean;
}): React.JSX.Element {
  const c = strings.onboarding.phone;
  return (
    <View>
      <StepHeading title={c.title} body={c.body} />
      <Text
        variant="caption"
        tone="muted"
        className="mt-8 mb-2 uppercase"
        style={{ letterSpacing: 0.6 }}
      >
        {c.label}
      </Text>
      <View
        className="flex-row items-center"
        style={{
          borderRadius: radius.input,
          borderWidth: 1,
          borderColor: showError ? colors.sos : inkAlpha.border,
          backgroundColor: colors.whitewash,
          paddingHorizontal: 14,
          height: 56,
        }}
      >
        <Text variant="mono" tone="secondary" style={{ fontFamily: fonts.monoMedium, fontSize: 18 }}>
          +91
        </Text>
        <TextInput
          value={value}
          onChangeText={onChange}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          autoComplete="tel"
          maxLength={12}
          placeholder={c.placeholder}
          placeholderTextColor={inkAlpha.muted}
          autoFocus
          accessibilityLabel={c.label}
          style={{
            flex: 1,
            marginLeft: 10,
            fontFamily: fonts.monoMedium,
            fontSize: 18,
            color: colors.ink,
            letterSpacing: 1,
          }}
        />
      </View>
      {showError ? (
        <Text variant="caption" tone="sos" className="mt-2">
          {c.invalid}
        </Text>
      ) : null}
    </View>
  );
}

function OtpStep({
  phone,
  value,
  onChange,
  onComplete,
  showError,
  onResend,
}: {
  phone: string;
  value: string;
  onChange: (v: string) => void;
  onComplete: () => void;
  showError: boolean;
  onResend: () => void;
}): React.JSX.Element {
  const c = strings.onboarding.otp;
  return (
    <View>
      <StepHeading title={c.title} body={c.body(phone)} />
      <View className="mt-8">
        <OtpInput
          value={value}
          onChange={onChange}
          onComplete={onComplete}
          accessibilityLabel={c.title}
        />
      </View>
      {showError ? (
        <Text variant="caption" tone="sos" className="mt-3">
          {c.invalid}
        </Text>
      ) : (
        <Text variant="caption" tone="muted" className="mt-3">
          {c.demoHint}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={c.resend}
        onPress={onResend}
        hitSlop={8}
        className="self-start mt-5 py-1"
      >
        <Text variant="secondary" tone="indigo">
          {c.resend}
        </Text>
      </Pressable>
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
  phoneSending,
  otpVerifying,
  optingIn,
  canSend,
  canVerify,
  onWelcome,
  onSend,
  onVerify,
  onOptIn,
  onVolunteerSkip,
  onPermissions,
  onSkipAll,
}: {
  step: Step;
  phoneSending: boolean;
  otpVerifying: boolean;
  optingIn: boolean;
  canSend: boolean;
  canVerify: boolean;
  onWelcome: () => void;
  onSend: () => void;
  onVerify: () => void;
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
          <SkipLink label={o.skip} onPress={onSkipAll} />
        </>
      );
    case "phone":
      return (
        <Button
          label={phoneSending ? o.phone.sending : o.phone.cta}
          onPress={onSend}
          disabled={!canSend || phoneSending}
        />
      );
    case "otp":
      return (
        <Button
          label={otpVerifying ? o.otp.verifying : o.otp.cta}
          onPress={onVerify}
          disabled={!canVerify || otpVerifying}
        />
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

/** A quiet secondary path under the primary CTA (skip / maybe later). */
function SkipLink({ label, onPress }: { label: string; onPress: () => void }): React.JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={10}
      className="items-center mt-3 py-2"
    >
      <Text variant="secondary" tone="indigo">
        {label}
      </Text>
    </Pressable>
  );
}
