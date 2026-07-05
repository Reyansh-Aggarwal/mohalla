/**
 * NearbyCaseCard — one open case in the volunteer's "Nearby" list.
 *
 * Thumbnail, category, mono `id · distance`, a one-line description, and an
 * inline **Claim this case** action. An active SOS row wears sos styling (a red
 * hairline edge + the emergency badge) — red is never decorative here, it marks
 * a real emergency. Tapping the row (outside the claim button) pushes the full
 * case detail.
 *
 * Motion (named before built — animation-vocabulary):
 *  - **Press feedback** (the row is heard): scale 0.98, micro, reduced-motion
 *    aware — the same feel Button/MyReportCard use. A tens/day surface, so
 *    restrained, no delight.
 *  - **Claim settle** (a "showing up" moment, NOT the signature): on a
 *    successful claim the claim button cross-dissolves out (micro) while a small
 *    neem check scales 0.6→1 on the token spring and a "You've got this one."
 *    line fades + rises 6px in (standard, ease-out). Deliberately quiet — this
 *    mirrors Phase 5's ThankAction Settle; the boldness budget is the map pin
 *    drop (CLAUDE.md). The claimed row then animates out of the Nearby list via
 *    the list's own layout animator (the case leaves the snapshot filter).
 *  - **Reduced motion**: straight fade, no rise, no spring; the confirmation
 *    still appears. Transform + opacity only (GPU).
 */

import { useCallback, useEffect, useState } from "react";
import { Image, Pressable, View, type PressableProps } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { StatusBadge, Text } from "@/ui";
import { colors, fonts, motion, radius } from "@/ui/tokens";
import type { Case } from "@/data";
import { strings } from "@/lib/strings";
import { CategoryGlyph, displayStatus, isUrgent } from "@/features/map";
import { formatDistance } from "./formatDistance";

const easeOut = Easing.bezier(...motion.easeOut);

export type NearbyCaseCardProps = {
  case: Case;
  distanceM: number;
  /** Open the full case detail. */
  onPress: (id: string) => void;
  /** Claim the case. Resolves once the write lands (or rejects on failure). */
  onClaim: (id: string) => Promise<void>;
};

export function NearbyCaseCard({
  case: c,
  distanceM,
  onPress,
  onClaim,
}: NearbyCaseCardProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const status = displayStatus(c);
  const urgent = isUrgent(c);
  const thumb = c.media[0]?.uri ?? null;

  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [error, setError] = useState(false);

  // Press feedback.
  const scale = useSharedValue(1);
  const onPressIn = useCallback<NonNullable<PressableProps["onPressIn"]>>(() => {
    scale.value = reduceMotion
      ? 1
      : withTiming(0.98, { duration: motion.duration.micro, easing: easeOut });
  }, [reduceMotion, scale]);
  const onPressOut = useCallback<NonNullable<PressableProps["onPressOut"]>>(() => {
    scale.value = withTiming(1, { duration: motion.duration.micro, easing: easeOut });
  }, [scale]);
  const rowStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  // Claim settle — cross-dissolve to the confirmation line.
  const buttonOpacity = useSharedValue(1);
  const confirmOpacity = useSharedValue(0);
  const confirmRise = useSharedValue(reduceMotion ? 0 : 6);
  const checkScale = useSharedValue(reduceMotion ? 1 : 0.6);

  useEffect(() => {
    if (!claimed) return;
    if (reduceMotion) {
      buttonOpacity.value = withTiming(0, { duration: motion.duration.micro });
      confirmOpacity.value = withTiming(1, { duration: motion.duration.standard });
      confirmRise.value = 0;
      checkScale.value = 1;
      return;
    }
    buttonOpacity.value = withTiming(0, {
      duration: motion.duration.micro,
      easing: easeOut,
    });
    confirmOpacity.value = withTiming(1, {
      duration: motion.duration.standard,
      easing: easeOut,
    });
    confirmRise.value = withTiming(0, {
      duration: motion.duration.standard,
      easing: easeOut,
    });
    checkScale.value = withSpring(1, motion.spring);
  }, [claimed, reduceMotion, buttonOpacity, confirmOpacity, confirmRise, checkScale]);

  const buttonStyle = useAnimatedStyle(() => ({ opacity: buttonOpacity.value }));
  const confirmStyle = useAnimatedStyle(() => ({
    opacity: confirmOpacity.value,
    transform: [{ translateY: confirmRise.value }],
  }));
  const checkStyle = useAnimatedStyle(() => ({ transform: [{ scale: checkScale.value }] }));

  const claim = useCallback(async () => {
    setClaiming(true);
    setError(false);
    try {
      await onClaim(c.id);
      setClaimed(true);
    } catch {
      setError(true);
    } finally {
      setClaiming(false);
    }
  }, [onClaim, c.id]);

  const description =
    c.description.trim().length > 0
      ? c.description.trim()
      : strings.myReports.noDescription;

  return (
    <Animated.View style={rowStyle}>
      <View
        style={{
          borderRadius: radius.card,
          borderWidth: 1,
          borderColor: urgent ? colors.sos : "rgba(31,36,55,0.08)",
        }}
        className="bg-whitewash p-3"
      >
        {/* Tap target: the row body opens the case. The claim button below is a
            separate press so tapping it never navigates. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${strings.category[c.category].label}, ${c.id}, ${strings.status[status]}`}
          onPress={() => onPress(c.id)}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          className="flex-row items-stretch"
        >
          {/* Thumbnail (or a quiet tinted glyph tile). */}
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: radius.input,
              overflow: "hidden",
              backgroundColor: urgent ? "rgba(217,59,59,0.08)" : "rgba(52,81,143,0.06)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {thumb ? (
              <Image
                source={{ uri: thumb }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
            ) : (
              <CategoryGlyph
                category={c.category}
                color={urgent ? colors.sos : colors.indigo}
                size={24}
              />
            )}
          </View>

          <View className="flex-1 ml-3 justify-center">
            <View className="flex-row items-center justify-between">
              <Text variant="section" numberOfLines={1} className="flex-1 mr-2">
                {strings.category[c.category].label}
              </Text>
              <StatusBadge status={status} />
            </View>

            <View className="flex-row items-center mt-0.5">
              <Text variant="mono" tone="muted">
                {c.id}
              </Text>
              <Text variant="mono" tone="muted" className="mx-1.5">
                ·
              </Text>
              <Text variant="mono" tone={urgent ? "sos" : "muted"}>
                {formatDistance(distanceM)}
              </Text>
            </View>

            <Text
              variant="secondary"
              tone="secondary"
              numberOfLines={1}
              className="mt-1"
            >
              {description}
            </Text>
          </View>
        </Pressable>

        {/* Claim action / settled confirmation — the "showing up" moment. */}
        <View className="mt-3">
          {claimed ? (
            <Animated.View
              style={[{ flexDirection: "row", alignItems: "center" }, confirmStyle]}
            >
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
              </Animated.View>
              <Text
                variant="secondary"
                tone="ink"
                style={{ fontFamily: fonts.bodyMedium }}
              >
                {strings.volunteer.claimedLine}
              </Text>
            </Animated.View>
          ) : (
            <Animated.View style={buttonStyle}>
              <ClaimButton
                label={claiming ? strings.volunteer.claiming : strings.volunteer.claim}
                disabled={claiming}
                onPress={() => void claim()}
              />
              {error ? (
                <Text variant="secondary" tone="sos" className="mt-2">
                  {strings.volunteer.claimError}
                </Text>
              ) : null}
            </Animated.View>
          )}
        </View>
      </View>
    </Animated.View>
  );
}

/**
 * A compact secondary claim button (indigo — the volunteer identity colour,
 * never marigold: the dashboard's single marigold is spent elsewhere / the
 * opt-in). Press feedback matches the app (scale 0.97, micro, reduced-motion).
 */
function ClaimButton({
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
        accessibilityLabel={strings.volunteer.claim}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={{
          height: 44,
          borderRadius: radius.input,
          backgroundColor: "rgba(52,81,143,0.10)",
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.6 : 1,
        }}
      >
        <Text variant="body" tone="indigo" style={{ fontFamily: fonts.bodySemibold }}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
