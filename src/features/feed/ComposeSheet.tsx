/**
 * ComposeSheet — write a community-feed post. A bottom sheet on the floating
 * layer (exact ManageCaseSheet pattern: whitewash, top radius 24, elevation.
 * float, scrim rgba(31,36,55,0.32)).
 *
 * Contents: a multiline text field (in-voice placeholder), an optional photo
 * attach via the reused report-flow `useMediaCapture` (preview + remove ×), a
 * quiet mono character counter that appears only near the cap, and a marigold
 * **Post update** button (disabled until there's non-empty text). On post,
 * `createPost` fires, the body cross-dissolves to a quiet neem-check "Update
 * posted." line (NOT a celebration bloom — posting an update isn't a resolve
 * moment; no marigold/neem *moment*), then the sheet closes.
 *
 * The Post button is the ONE marigold on this surface — the screen behind it is
 * covered by the scrim, so the "one marigold per screen" budget holds.
 *
 * Motion (named before built — animation-vocabulary):
 *  - **Sheet rise** (enter) / **sheet fall** (exit): `SlideInDown` + scrim fade
 *    (standard) in, snappier `SlideOutDown` (micro) out — asymmetric, the open
 *    is calmer than the dismiss. Reanimated layout animators honour OS reduced
 *    motion; reduced motion → FadeIn / FadeOut, no slide.
 *  - **Post settle** (a quiet *cross-dissolve*): the composed body cross-fades
 *    to a neem check + "Update posted." line — the check springs 0.6 → 1 (token
 *    spring, never from 0), the line fades + rises 6px (standard, ease-out).
 *    Mirrors ManageCaseSheet's NoteSettled. Quiet, not a bloom. Reduced motion →
 *    straight fade, no spring, no rise. Transform + opacity only (GPU).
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
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { Text } from "@/ui";
import { colors, elevation, fonts, inkAlpha, motion, radius, type as typeScale } from "@/ui/tokens";
import type { MediaAsset } from "@/data";
import { useRepository } from "@/data";
import { strings } from "@/lib/strings";
import { useMediaCapture } from "@/features/report";

const easeOut = Easing.bezier(...motion.easeOut);

/** Post length cap; the quiet counter appears within this many chars of it. */
const MAX_CHARS = 500;
const COUNTER_APPEARS_AT = 60;
/** How long the "Update posted." moment holds before the sheet closes. */
const POSTED_HOLD_MS = 1100;

export type ComposeSheetProps = {
  /** The author's id (the current user). */
  authorId: string;
  onClose: () => void;
};

export function ComposeSheet({ authorId, onClose }: ComposeSheetProps): React.JSX.Element {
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
          <SheetBody authorId={authorId} onClose={onClose} reduceMotion={reduceMotion} />
        </SafeAreaView>
      </Animated.View>
    </Modal>
  );
}

function SheetBody({
  authorId,
  onClose,
  reduceMotion,
}: {
  authorId: string;
  onClose: () => void;
  reduceMotion: boolean;
}): React.JSX.Element {
  const repo = useRepository();
  const capture = useMediaCapture();

  const [text, setText] = useState("");
  const [media, setMedia] = useState<MediaAsset | null>(null);
  const [posting, setPosting] = useState(false);
  const [posted, setPosted] = useState(false);
  const [error, setError] = useState(false);

  const takePhoto = useCallback(async () => {
    const asset = await capture.takePhoto();
    if (asset) setMedia(asset);
  }, [capture]);
  const pickPhoto = useCallback(async () => {
    const asset = await capture.pickPhoto();
    if (asset) setMedia(asset);
  }, [capture]);

  const post = useCallback(async () => {
    const body = text.trim();
    if (body.length === 0) return;
    setPosting(true);
    setError(false);
    try {
      await repo.createPost({ authorId, text: body, media: media ?? undefined });
      setPosted(true);
      setTimeout(onClose, POSTED_HOLD_MS);
    } catch {
      setError(true);
    } finally {
      setPosting(false);
    }
  }, [repo, authorId, text, media, onClose]);

  if (posted) {
    return <PostedMoment reduceMotion={reduceMotion} />;
  }

  const remaining = MAX_CHARS - text.length;
  const showCounter = remaining <= COUNTER_APPEARS_AT;
  const canPost = text.trim().length > 0 && !posting;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 12 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Grab handle. */}
        <View className="items-center mb-4">
          <View
            style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: "rgba(31,36,55,0.14)" }}
          />
        </View>

        <Text variant="title">{strings.feed.composeTitle}</Text>
        <Text variant="secondary" tone="secondary" className="mt-1 mb-3">
          {strings.feed.composePrompt}
        </Text>

        <TextInput
          value={text}
          onChangeText={(t) => setText(t.slice(0, MAX_CHARS))}
          placeholder={strings.feed.composePlaceholder}
          placeholderTextColor={inkAlpha.muted}
          multiline
          textAlignVertical="top"
          maxLength={MAX_CHARS}
          autoFocus
          style={{
            borderRadius: radius.input,
            borderWidth: 1,
            borderColor: inkAlpha.border,
            backgroundColor: colors.whitewash,
            paddingHorizontal: 14,
            paddingVertical: 12,
            minHeight: 108,
            fontFamily: fonts.body,
            fontSize: typeScale.body,
            color: colors.ink,
          }}
        />

        {/* Quiet mono counter — only near the cap. */}
        {showCounter ? (
          <Text variant="mono" tone="muted" className="mt-1.5 self-end" style={{ fontSize: 12 }}>
            {strings.feed.charsLeft(remaining)}
          </Text>
        ) : null}

        {/* Optional photo. */}
        {media ? (
          <View
            style={{
              marginTop: 14,
              width: 120,
              height: 120,
              borderRadius: radius.input,
              overflow: "hidden",
            }}
          >
            <Image
              source={{ uri: media.uri }}
              style={{ width: "100%", height: "100%" }}
              resizeMode="cover"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.feed.composeRemovePhoto}
              onPress={() => setMedia(null)}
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
          <View className="flex-row mt-3" style={{ gap: 10 }}>
            <QuietAction label={strings.feed.composeTakePhoto} onPress={() => void takePhoto()} />
            <QuietAction label={strings.feed.composePickPhoto} onPress={() => void pickPhoto()} />
          </View>
        )}
        {capture.denial ? (
          <Text variant="caption" tone="secondary" className="mt-2">
            {capture.denial.message}
          </Text>
        ) : null}

        {error ? (
          <Text variant="secondary" tone="sos" className="mt-3">
            {strings.feed.postError}
          </Text>
        ) : null}

        {/* The one marigold on this surface — post the update. */}
        <View className="mt-4">
          <PostButton
            label={posting ? strings.feed.posting : strings.feed.post}
            disabled={!canPost}
            onPress={() => void post()}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** The quiet settled "Update posted." line — a neem check + one line. Mirrors
 *  ManageCaseSheet's NoteSettled: quiet, not a bloom (posting isn't a resolve). */
function PostedMoment({ reduceMotion }: { reduceMotion: boolean }): React.JSX.Element {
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

  const bodyStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: rise.value }],
  }));
  const checkStyle = useAnimatedStyle(() => ({ transform: [{ scale: check.value }] }));

  return (
    <View className="items-center justify-center px-8" style={{ paddingVertical: 48 }}>
      <Animated.View
        style={[
          {
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: colors.neem,
            alignItems: "center",
            justifyContent: "center",
          },
          checkStyle,
        ]}
      >
        <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
          <Path
            d="M6 12.5 10.5 17 18 8"
            stroke={colors.whitewash}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Animated.View>
      <Animated.View style={[{ marginTop: 16 }, bodyStyle]}>
        <Text variant="section" tone="ink" className="text-center">
          {strings.feed.posted}
        </Text>
      </Animated.View>
    </View>
  );
}

/** A quiet indigo-tinted supporting action (photo capture). Press feedback
 *  matches the app. */
function QuietAction({
  label,
  onPress,
}: {
  label: string;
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
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={{
          borderRadius: radius.input,
          backgroundColor: "rgba(52,81,143,0.10)",
          paddingHorizontal: 16,
          height: 44,
          justifyContent: "center",
        }}
      >
        <Text variant="body" tone="indigo" style={{ fontFamily: fonts.bodySemibold }}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

/** The one marigold action on the sheet — post the update. Full-width, press
 *  feedback matches the app. */
function PostButton({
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
        accessibilityLabel={strings.feed.post}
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
