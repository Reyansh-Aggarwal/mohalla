/**
 * ManageCaseSheet — the volunteer's actions on a case they've claimed.
 *
 * A bottom sheet (the floating layer: soft single shadow, top-rounded) hosting
 * two things a volunteer does after claiming:
 *  1. **Post an update** — a short on-the-way note via `updateCaseStatus`
 *     (status stays acknowledged, note appended). It surfaces in the case
 *     detail timeline caption. Quick-note chips fill the field fast.
 *  2. **Resolve with proof** — capture/pick an "after" photo (reused report-flow
 *     `useMediaCapture`), an optional closing note, then `resolveCase`. This is
 *     the emotional payoff: a restrained **neem** confirmation, one-shot.
 *
 * Motion (named before built — animation-vocabulary):
 *  - **Sheet rise** (enter) / **sheet fall** (exit): the sheet enters with
 *    `SlideInDown` + a scrim fade (standard), leaves snappier with `SlideOutDown`
 *    (micro) — asymmetric: the deliberate open is calmer than the dismissal. Uses
 *    Reanimated layout animators, which honour OS reduced motion.
 *  - **Note settle**: after posting an update the note block cross-dissolves to a
 *    small neem-check "Update posted." line (micro out / standard in), mirroring
 *    the ThankAction Settle. Quiet — not a celebration.
 *  - **Resolution bloom (neem)**: on resolve, a one-shot soft neem radial glow
 *    expands once behind a neem check that scales 0.6→1 on the token spring
 *    (never from 0), then a title + line fade/rise in. NOT the marigold report
 *    bloom — neem is the resolved/healing colour (CLAUDE.md). One-shot, never
 *    loops; holds, then closes the sheet.
 *  - **Reduced motion**: sheet + scrim fade only (no slide), settle/bloom become
 *    calm fades, no spring, no radial glow. Transform + opacity only (GPU).
 */

import { useCallback, useEffect, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { Text } from "@/ui";
import {
  colors,
  elevation,
  fonts,
  inkAlpha,
  motion,
  radius,
  type as typeScale,
} from "@/ui/tokens";
import type { Case, MediaAsset } from "@/data";
import { useRepository } from "@/data";
import { strings } from "@/lib/strings";
import { useMediaCapture } from "@/features/report";

const easeOut = Easing.bezier(...motion.easeOut);
/** How long the resolution moment holds before the sheet closes. */
const RESOLVED_HOLD_MS = 1500;

export type ManageCaseSheetProps = {
  case: Case;
  /** The acting volunteer's id (the current user). */
  volunteerId: string;
  onClose: () => void;
};

export function ManageCaseSheet({
  case: c,
  volunteerId,
  onClose,
}: ManageCaseSheetProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();

  return (
    <Modal transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      {/* Scrim — tap to dismiss. */}
      <Animated.View
        entering={FadeIn.duration(motion.duration.standard)}
        exiting={FadeOut.duration(motion.duration.micro)}
        style={{ flex: 1, backgroundColor: "rgba(31,36,55,0.32)" }}
      >
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel={strings.actions.back} />
      </Animated.View>

      {/* Sheet — floating layer, top-rounded, soft shadow. */}
      <Animated.View
        entering={reduceMotion ? FadeIn.duration(motion.duration.standard) : SlideInDown.duration(motion.duration.standard)}
        exiting={reduceMotion ? FadeOut.duration(motion.duration.micro) : SlideOutDown.duration(motion.duration.micro)}
        style={[
          {
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: colors.whitewash,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            maxHeight: "88%",
          },
          elevation.float,
        ]}
      >
        <SafeAreaView edges={["bottom"]}>
          <SheetBody case={c} volunteerId={volunteerId} onClose={onClose} reduceMotion={reduceMotion} />
        </SafeAreaView>
      </Animated.View>
    </Modal>
  );
}

function SheetBody({
  case: c,
  volunteerId,
  onClose,
  reduceMotion,
}: {
  case: Case;
  volunteerId: string;
  onClose: () => void;
  reduceMotion: boolean;
}): React.JSX.Element {
  const repo = useRepository();
  const capture = useMediaCapture();

  // Note (post-an-update) state.
  const [note, setNote] = useState("");
  const [posting, setPosting] = useState(false);
  const [notePosted, setNotePosted] = useState(false);
  const [noteError, setNoteError] = useState(false);

  // Resolve state.
  const [proof, setProof] = useState<MediaAsset | null>(null);
  const [resolveNote, setResolveNote] = useState("");
  const [resolving, setResolving] = useState(false);
  const [resolveError, setResolveError] = useState(false);
  const [needProof, setNeedProof] = useState(false);
  const [resolved, setResolved] = useState(false);

  const postNote = useCallback(async () => {
    const text = note.trim();
    if (text.length === 0) return;
    setPosting(true);
    setNoteError(false);
    try {
      // Status stays acknowledged; the note is what the reporter sees.
      await repo.updateCaseStatus(c.id, "acknowledged", volunteerId, text);
      setNotePosted(true);
    } catch {
      setNoteError(true);
    } finally {
      setPosting(false);
    }
  }, [repo, c.id, volunteerId, note]);

  const takeProof = useCallback(async () => {
    const asset = await capture.takePhoto();
    if (asset) {
      setProof(asset);
      setNeedProof(false);
    }
  }, [capture]);
  const pickProof = useCallback(async () => {
    const asset = await capture.pickPhoto();
    if (asset) {
      setProof(asset);
      setNeedProof(false);
    }
  }, [capture]);

  const resolve = useCallback(async () => {
    if (!proof) {
      setNeedProof(true);
      return;
    }
    setResolving(true);
    setResolveError(false);
    try {
      await repo.resolveCase(c.id, volunteerId, proof.uri, resolveNote.trim() || undefined);
      setResolved(true);
      // Hold on the neem moment, then close.
      setTimeout(onClose, RESOLVED_HOLD_MS);
    } catch {
      setResolveError(true);
    } finally {
      setResolving(false);
    }
  }, [repo, c.id, volunteerId, proof, resolveNote, onClose]);

  if (resolved) {
    return <ResolvedMoment reduceMotion={reduceMotion} />;
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 12 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Grab handle + header. */}
        <View className="items-center mb-4">
          <View
            style={{
              width: 40,
              height: 4,
              borderRadius: 2,
              backgroundColor: "rgba(31,36,55,0.14)",
            }}
          />
        </View>

        <View className="flex-row items-center justify-between">
          <Text variant="title" className="flex-1 mr-3">
            {strings.category[c.category].label}
          </Text>
          <Text variant="mono" tone="muted">
            {c.id}
          </Text>
        </View>

        {/* ── Post an update ─────────────────────────────────────────────── */}
        <Text
          variant="caption"
          tone="muted"
          className="mt-6 mb-2 uppercase"
          style={{ letterSpacing: 0.6 }}
        >
          {strings.volunteer.noteHeading}
        </Text>

        {notePosted ? (
          <NoteSettled reduceMotion={reduceMotion} />
        ) : (
          <>
            <Text variant="secondary" tone="secondary" className="mb-2">
              {strings.volunteer.notePrompt}
            </Text>
            {/* Quick-note chips — tap to fill fast. */}
            <View className="flex-row flex-wrap mb-2" style={{ gap: 8 }}>
              {strings.volunteer.quickNotes.map((q) => (
                <Pressable
                  key={q}
                  accessibilityRole="button"
                  accessibilityLabel={q}
                  onPress={() => setNote(q)}
                  style={{
                    borderRadius: radius.pill,
                    borderWidth: 1,
                    borderColor: inkAlpha.border,
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                  }}
                >
                  <Text variant="caption" tone="secondary">
                    {q}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder={strings.volunteer.notePlaceholder}
              placeholderTextColor={inkAlpha.muted}
              style={fieldStyle}
            />
            <View className="flex-row mt-2">
              <QuietAction
                label={posting ? strings.volunteer.postingNote : strings.volunteer.postNote}
                disabled={posting || note.trim().length === 0}
                onPress={() => void postNote()}
              />
            </View>
            {noteError ? (
              <Text variant="secondary" tone="sos" className="mt-2">
                {strings.volunteer.noteError}
              </Text>
            ) : null}
          </>
        )}

        {/* ── Resolve with proof ─────────────────────────────────────────── */}
        <Text
          variant="caption"
          tone="muted"
          className="mt-7 mb-2 uppercase"
          style={{ letterSpacing: 0.6 }}
        >
          {strings.volunteer.resolveHeading}
        </Text>
        <Text variant="secondary" tone="secondary" className="mb-3">
          {strings.volunteer.resolvePrompt}
        </Text>

        {proof ? (
          <View
            style={{
              width: 120,
              height: 120,
              borderRadius: radius.input,
              overflow: "hidden",
            }}
          >
            <Image
              source={{ uri: proof.uri }}
              style={{ width: "100%", height: "100%" }}
              resizeMode="cover"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.volunteer.resolveRetakePhoto}
              onPress={() => setProof(null)}
              hitSlop={8}
              style={{
                position: "absolute",
                top: 4,
                right: 4,
                width: 22,
                height: 22,
                borderRadius: 11,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "rgba(31,36,55,0.72)",
              }}
            >
              <Text variant="caption" tone="onColor">
                ×
              </Text>
            </Pressable>
          </View>
        ) : (
          <View className="flex-row" style={{ gap: 10 }}>
            <QuietAction label={strings.volunteer.resolveTakePhoto} onPress={() => void takeProof()} />
            <QuietAction label={strings.volunteer.resolvePickPhoto} onPress={() => void pickProof()} />
          </View>
        )}
        {capture.denial ? (
          <Text variant="caption" tone="secondary" className="mt-2">
            {capture.denial.message}
          </Text>
        ) : null}
        {needProof ? (
          <Text variant="caption" tone="sos" className="mt-2">
            {strings.volunteer.needProof}
          </Text>
        ) : null}

        <TextInput
          value={resolveNote}
          onChangeText={setResolveNote}
          placeholder={strings.volunteer.resolveNotePlaceholder}
          placeholderTextColor={inkAlpha.muted}
          multiline
          textAlignVertical="top"
          style={[fieldStyle, { marginTop: 12, minHeight: 72 }]}
        />

        {resolveError ? (
          <Text variant="secondary" tone="sos" className="mt-3">
            {strings.volunteer.resolveError}
          </Text>
        ) : null}

        {/* The one marigold action on the sheet: mark resolved. */}
        <View className="mt-4">
          <ResolveButton
            label={resolving ? strings.volunteer.resolving : strings.volunteer.resolve}
            disabled={resolving}
            onPress={() => void resolve()}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const fieldStyle = {
  borderRadius: radius.input,
  borderWidth: 1,
  borderColor: inkAlpha.border,
  backgroundColor: colors.whitewash,
  paddingHorizontal: 14,
  paddingVertical: 12,
  fontFamily: fonts.body,
  fontSize: typeScale.body,
  color: colors.ink,
} as const;

/** The settled "Update posted." line after posting a note. */
function NoteSettled({ reduceMotion }: { reduceMotion: boolean }): React.JSX.Element {
  const opacity = useSharedValue(0);
  const rise = useSharedValue(reduceMotion ? 0 : 6);
  const check = useSharedValue(reduceMotion ? 1 : 0.6);

  useEffect(() => {
    if (reduceMotion) {
      opacity.value = withTiming(1, { duration: motion.duration.standard });
      return;
    }
    opacity.value = withTiming(1, { duration: motion.duration.standard, easing: easeOut });
    rise.value = withTiming(0, { duration: motion.duration.standard, easing: easeOut });
    check.value = withSpring(1, motion.spring);
  }, [reduceMotion, opacity, rise, check]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: rise.value }],
  }));
  const checkStyle = useAnimatedStyle(() => ({ transform: [{ scale: check.value }] }));

  return (
    <Animated.View style={[{ flexDirection: "row", alignItems: "center" }, style]}>
      <Animated.View
        style={[
          {
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: colors.neem,
            alignItems: "center",
            justifyContent: "center",
            marginRight: 8,
          },
          checkStyle,
        ]}
      >
        <MiniCheck />
      </Animated.View>
      <Text variant="body" tone="ink" style={{ fontFamily: fonts.bodyMedium }}>
        {strings.volunteer.notePosted}
      </Text>
    </Animated.View>
  );
}

/**
 * The neem resolution moment — the payoff. A one-shot neem bloom behind a neem
 * check, then the title + line. Never the marigold report bloom (neem is
 * healing). Holds, then the sheet closes (handled by the caller's timeout).
 */
function ResolvedMoment({ reduceMotion }: { reduceMotion: boolean }): React.JSX.Element {
  const bloom = useSharedValue(0);
  const mark = useSharedValue(reduceMotion ? 1 : 0.6);
  const markOpacity = useSharedValue(0);
  const bodyOpacity = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      markOpacity.value = withTiming(1, { duration: motion.duration.standard });
      bodyOpacity.value = withDelay(120, withTiming(1, { duration: motion.duration.standard }));
      return;
    }
    bloom.value = withTiming(1, { duration: motion.duration.signature, easing: easeOut });
    markOpacity.value = withTiming(1, { duration: motion.duration.micro, easing: easeOut });
    mark.value = withDelay(60, withSpring(1, motion.spring));
    bodyOpacity.value = withDelay(
      motion.duration.standard,
      withTiming(1, { duration: motion.duration.standard, easing: easeOut }),
    );
  }, [reduceMotion, bloom, mark, markOpacity, bodyOpacity]);

  const bloomStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.4 + bloom.value * 1.6 }],
    opacity: (1 - bloom.value) * 0.45,
  }));
  const markStyle = useAnimatedStyle(() => ({
    opacity: markOpacity.value,
    transform: [{ scale: mark.value }],
  }));
  const bodyStyle = useAnimatedStyle(() => ({
    opacity: bodyOpacity.value,
    transform: [{ translateY: (1 - bodyOpacity.value) * 6 }],
  }));

  return (
    <View className="items-center justify-center px-8" style={{ paddingVertical: 56 }}>
      <View style={{ alignItems: "center", justifyContent: "center" }}>
        <Animated.View
          style={[
            {
              position: "absolute",
              width: 132,
              height: 132,
              borderRadius: 66,
              backgroundColor: colors.neem,
            },
            bloomStyle,
          ]}
        />
        <Animated.View
          style={[
            {
              width: 88,
              height: 88,
              borderRadius: 44,
              backgroundColor: colors.neem,
              alignItems: "center",
              justifyContent: "center",
            },
            markStyle,
          ]}
        >
          <Svg width={40} height={40} viewBox="0 0 24 24" fill="none">
            <Path
              d="M6 12.5 10.5 17 18 8"
              stroke={colors.whitewash}
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </Animated.View>
      </View>

      <Animated.View style={[{ alignItems: "center", marginTop: 24 }, bodyStyle]}>
        <Text variant="display" tone="ink" className="text-center">
          {strings.volunteer.resolvedTitle}
        </Text>
        <Text
          variant="secondary"
          tone="secondary"
          className="mt-2 text-center"
          style={{ maxWidth: 280 }}
        >
          {strings.volunteer.resolvedBody}
        </Text>
      </Animated.View>
    </View>
  );
}

/** A quiet indigo-tinted supporting action (photo capture, post note). Press
 *  feedback matches the app. */
function QuietAction({
  label,
  disabled = false,
  onPress,
}: {
  label: string;
  disabled?: boolean;
  onPress: () => void;
}): React.JSX.Element {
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
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={{
          borderRadius: radius.input,
          backgroundColor: "rgba(52,81,143,0.10)",
          paddingHorizontal: 16,
          height: 44,
          justifyContent: "center",
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <Text variant="body" tone="indigo" style={{ fontFamily: fonts.bodySemibold }}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

/** The one marigold action on the sheet — mark resolved. Full-width, press
 *  feedback matches the Button primitive. */
function ResolveButton({
  label,
  disabled,
  onPress,
}: {
  label: string;
  disabled: boolean;
  onPress: () => void;
}): React.JSX.Element {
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
        accessibilityLabel={strings.volunteer.resolve}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={{
          height: 56,
          borderRadius: radius.input,
          backgroundColor: colors.marigold,
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <Text variant="body" tone="ink" style={{ fontFamily: fonts.bodySemibold }}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

function MiniCheck(): React.JSX.Element {
  return (
    <View
      style={{
        width: 8,
        height: 4,
        borderLeftWidth: 2,
        borderBottomWidth: 2,
        borderColor: colors.whitewash,
        transform: [{ rotate: "-45deg" }],
        marginTop: -2,
      }}
    />
  );
}
