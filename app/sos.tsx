/**
 * SOS — the compressed emergency variant. One screen: a compact 4-way category
 * selector (required — volunteers need to know what they're coming to), an
 * optional quick photo, an optional short note, and one giant sos-red "Send SOS"
 * pill. Location is fetched in the background while the user acts (no waiting on
 * a fix; we send what we have). No dedup — emergencies don't wait.
 *
 * Red (`sos` token) is allowed here — this is the one SOS surface. The
 * confirmation is faster and plainer than the normal flow, then dismiss to the
 * map where the pin drops (SOS pins pulse stronger, already built).
 */

import { useCallback, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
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
import { strings } from "@/lib/strings";
import {
  useRepository,
  type Category,
  type MediaAsset,
  type NewCaseInput,
} from "@/data";
import { CategoryGlyph } from "@/features/map";
import { useLocationFetch, useMediaCapture } from "@/features/report";

const CATEGORIES: readonly Category[] = [
  "injured",
  "abuse",
  "stray_hazard",
  "dead",
];

const easeOut = Easing.bezier(...motion.easeOut);
const SENT_HOLD_MS = 1100;

export default function SosScreen(): React.JSX.Element {
  const router = useRouter();
  const repo = useRepository();

  const location = useLocationFetch();
  const capture = useMediaCapture();

  const [category, setCategory] = useState<Category | null>(null);
  const [photo, setPhoto] = useState<MediaAsset | null>(null);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(false);
  const [sent, setSent] = useState(false);
  const [showNeedCategory, setShowNeedCategory] = useState(false);

  const takePhoto = useCallback(async () => {
    const asset = await capture.takePhoto();
    if (asset) setPhoto(asset);
  }, [capture]);
  const pickPhoto = useCallback(async () => {
    const asset = await capture.pickPhoto();
    if (asset) setPhoto(asset);
  }, [capture]);

  const send = useCallback(async () => {
    if (!category) {
      setShowNeedCategory(true);
      return;
    }
    setSending(true);
    setError(false);
    try {
      const reporter = (await repo.getCurrentUser()).id;
      const input: NewCaseInput = {
        category,
        sos: true,
        media: photo ? [photo] : [],
        location: location.location,
        description: note.trim(),
        anonymous: false,
        reporterId: reporter,
      };
      await repo.createCase(input);
      setSent(true);
      // Dismiss to the map after a brief beat; the SOS pin drops there (its
      // pulse is stronger — already built into CasePin).
      setTimeout(() => router.back(), SENT_HOLD_MS);
    } catch {
      setError(true);
    } finally {
      setSending(false);
    }
  }, [category, photo, note, location.location, repo, router]);

  if (sent) {
    return (
      <SafeAreaView className="flex-1 bg-whitewash" edges={["top", "bottom"]}>
        <SosSent />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-whitewash" edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Header — emergency framing + close. */}
        <View className="px-5 pt-2 flex-row items-center justify-between h-12">
          <View className="flex-row items-center">
            <View
              style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: colors.sos,
                marginRight: 8,
              }}
            />
            <Text variant="section" tone="sos">
              {strings.sos.title}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.sos.close}
            onPress={() => router.back()}
            hitSlop={10}
            className="h-11 w-11 items-center justify-center"
          >
            <CloseMark />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 12, flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Category — required, compact chips, fast to tap. */}
          <Text variant="title">{strings.sos.categoryPrompt}</Text>
          <View className="mt-4 flex-row flex-wrap" style={{ gap: 10 }}>
            {CATEGORIES.map((c) => (
              <CategoryPick
                key={c}
                category={c}
                selected={category === c}
                onPress={() => {
                  setCategory(c);
                  setShowNeedCategory(false);
                }}
              />
            ))}
          </View>
          {showNeedCategory ? (
            <Text variant="caption" tone="sos" className="mt-2">
              {strings.sos.needCategory}
            </Text>
          ) : null}

          {/* Quick photo — optional. */}
          <Text variant="section" className="mt-7">
            {strings.sos.photoPrompt}
          </Text>
          {photo ? (
            <View
              className="mt-3"
              style={{
                width: 96,
                height: 96,
                borderRadius: radius.input,
                overflow: "hidden",
              }}
            >
              <Image
                source={{ uri: photo.uri }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={strings.report.removePhoto}
                onPress={() => setPhoto(null)}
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
            <View className="mt-3 flex-row" style={{ gap: 10 }}>
              <QuietButton label={strings.sos.takePhoto} onPress={() => void takePhoto()} />
              <QuietButton
                label={strings.sos.pickFromLibrary}
                onPress={() => void pickPhoto()}
              />
            </View>
          )}
          {capture.denial ? (
            <View className="mt-2">
              <Text variant="caption" tone="secondary">
                {capture.denial.message}
              </Text>
            </View>
          ) : null}

          {/* Optional note. */}
          <Text variant="section" className="mt-7">
            {strings.sos.notePrompt}
          </Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder={strings.sos.notePlaceholder}
            placeholderTextColor={inkAlpha.muted}
            style={{
              marginTop: 10,
              borderRadius: radius.input,
              borderWidth: 1,
              borderColor: inkAlpha.border,
              backgroundColor: colors.whitewash,
              paddingHorizontal: 14,
              paddingVertical: 12,
              fontFamily: fonts.body,
              fontSize: typeScale.body,
              color: colors.ink,
            }}
          />

          {/* Location status — fetched in the background, never blocks. */}
          <Text variant="mono" tone="muted" className="mt-4">
            {location.phase === "fetching"
              ? strings.sos.locating
              : location.phase === "denied"
                ? strings.sos.locationDenied
                : strings.sos.located}
          </Text>
        </ScrollView>

        {/* The one giant sos-red action. */}
        <View className="px-5 pb-2 pt-2">
          {error ? (
            <Text variant="secondary" tone="sos" className="mb-3 text-center">
              {strings.sos.sendError}
            </Text>
          ) : null}
          <SendButton
            label={sending ? strings.sos.sending : strings.sos.send}
            disabled={sending}
            onPress={() => void send()}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** A compact required-category chip with its glyph. Selected = sos-tinted. */
function CategoryPick({
  category,
  selected,
  onPress,
}: {
  category: Category;
  selected: boolean;
  onPress: () => void;
}): React.JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={strings.category[category].label}
      onPress={onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        borderRadius: radius.pill,
        borderWidth: 1,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderColor: selected ? colors.sos : inkAlpha.border,
        backgroundColor: selected ? "rgba(217,59,59,0.10)" : colors.whitewash,
      }}
    >
      <CategoryGlyph
        category={category}
        color={selected ? colors.sos : colors.ink}
        size={18}
      />
      <Text
        variant="caption"
        tone={selected ? "sos" : "ink"}
        className="ml-2"
        style={{ fontFamily: fonts.bodySemibold }}
      >
        {strings.category[category].label}
      </Text>
    </Pressable>
  );
}

/** A quiet supporting button (indigo-tinted) for photo capture on SOS. */
function QuietButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}): React.JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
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
  );
}

/** The giant sos-red pill. Press feedback matches the app (scale 0.97, micro,
 *  reduced-motion aware). This is the only red action surface. */
function SendButton({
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

  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const onPressIn = useCallback(() => {
    scale.value = reduceMotion
      ? 1
      : withTiming(0.97, { duration: motion.duration.micro, easing: easeOut });
  }, [reduceMotion, scale]);
  const onPressOut = useCallback(() => {
    scale.value = withTiming(1, {
      duration: motion.duration.micro,
      easing: easeOut,
    });
  }, [scale]);

  return (
    <Animated.View style={animated}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={strings.sos.send}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[
          {
            height: 60,
            borderRadius: radius.pill,
            backgroundColor: colors.sos,
            alignItems: "center",
            justifyContent: "center",
            opacity: disabled ? 0.6 : 1,
          },
          elevation.float,
        ]}
      >
        <Text
          variant="section"
          tone="onColor"
          style={{ fontFamily: fonts.bodyBold, letterSpacing: 0.3 }}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

/** The plain, fast SOS confirmation — no celebration bloom (this is an
 *  emergency, not a win). A calm fade-in, then the handoff to the map. */
function SosSent(): React.JSX.Element {
  return (
    <View className="flex-1 items-center justify-center px-8">
      <Animated.View
        entering={FadeIn.duration(motion.duration.standard)}
        style={{ alignItems: "center" }}
      >
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: "rgba(217,59,59,0.12)",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Svg width={34} height={34} viewBox="0 0 24 24" fill="none">
            <Path
              d="M6 12.5 10.5 17 18 8"
              stroke={colors.sos}
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </View>
        <Text variant="title" tone="ink" className="mt-6 text-center">
          {strings.sos.sentTitle}
        </Text>
        <Text variant="secondary" tone="secondary" className="mt-2 text-center">
          {strings.sos.sentBody}
        </Text>
      </Animated.View>
    </View>
  );
}

function CloseMark(): React.JSX.Element {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5"
        stroke={colors.ink}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}
