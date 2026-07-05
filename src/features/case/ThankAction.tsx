/**
 * ThankAction — closes the kudos loop on a resolved case.
 *
 * Shown only when the case is resolved, the current user is the reporter, and
 * they haven't thanked yet. Pressing it calls `thankVolunteer`; the button
 * settles into a confirmation line.
 *
 * Motion (named before built — animation-vocabulary):
 *  - **Settle** (a quiet cross-dissolve, NOT a celebration bloom): the button
 *    fades out and the confirmation line fades in with a 6px rise, 250ms
 *    ease-out. A small neem check scales 0.7→1 on the token spring. This is a
 *    deliberately restrained micro-moment — the boldness budget is spent on the
 *    map pin drop (CLAUDE.md), so thanking lands warm but plain.
 *  - **Reduced motion**: straight fade, no rise, no spring; the confirmation
 *    still appears.
 *
 * Transform + opacity only. When the case already carries `thanked`, we render
 * the settled line directly (no animation on a page that just loads that way).
 */

import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { Button, Text } from "@/ui";
import { colors, fonts, motion } from "@/ui/tokens";
import { useRepository } from "@/data";
import { strings } from "@/lib/strings";

const easeOut = Easing.bezier(...motion.easeOut);

export type ThankActionProps = {
  caseId: string;
  /** The volunteer's display name (for the button + confirmation line). */
  volunteerName: string;
  /** Whether the case already carries thanked=true on load. */
  alreadyThanked: boolean;
  /** Bubble the new case up so the parent's state reflects thanked=true. */
  onThanked: () => void;
};

export function ThankAction({
  caseId,
  volunteerName,
  alreadyThanked,
  onThanked,
}: ThankActionProps): React.JSX.Element {
  const repo = useRepository();
  const reduceMotion = useReducedMotion();

  // "settled" = show the confirmation line. True from the start if the case
  // loaded already-thanked (no animation then — it was always this way).
  const [settled, setSettled] = useState(alreadyThanked);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(false);
  // Drives the one-time settle animation only when the user thanks *now*.
  const [animateIn, setAnimateIn] = useState(false);

  const buttonOpacity = useSharedValue(1);
  const confirmOpacity = useSharedValue(alreadyThanked ? 1 : 0);
  const confirmRise = useSharedValue(alreadyThanked || reduceMotion ? 0 : 6);
  const checkScale = useSharedValue(alreadyThanked ? 1 : 0.7);

  useEffect(() => {
    if (!animateIn) return;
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
  }, [animateIn, reduceMotion, buttonOpacity, confirmOpacity, confirmRise, checkScale]);

  const onThank = useCallback(async () => {
    setSending(true);
    setError(false);
    try {
      await repo.thankVolunteer(caseId);
      setSettled(true);
      setAnimateIn(true);
      onThanked();
    } catch {
      setError(true);
    } finally {
      setSending(false);
    }
  }, [repo, caseId, onThanked]);

  const buttonStyle = useAnimatedStyle(() => ({
    opacity: buttonOpacity.value,
  }));
  const confirmStyle = useAnimatedStyle(() => ({
    opacity: confirmOpacity.value,
    transform: [{ translateY: confirmRise.value }],
  }));
  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  return (
    <View>
      {/* The confirmation line. Rendered under/over the button; the button
          fades away to reveal it. Absolute-positioned when animating so the two
          share the same slot without a layout jump. */}
      {settled ? (
        <Animated.View
          style={[{ flexDirection: "row", alignItems: "center" }, confirmStyle]}
        >
          <Animated.View
            style={[
              {
                width: 22,
                height: 22,
                borderRadius: 11,
                backgroundColor: colors.neem,
                alignItems: "center",
                justifyContent: "center",
                marginRight: 10,
              },
              checkStyle,
            ]}
          >
            <View
              style={{
                width: 9,
                height: 5,
                borderLeftWidth: 2,
                borderBottomWidth: 2,
                borderColor: colors.whitewash,
                transform: [{ rotate: "-45deg" }],
                marginTop: -2,
              }}
            />
          </Animated.View>
          <Text
            variant="body"
            tone="ink"
            style={{ fontFamily: fonts.bodyMedium, flex: 1 }}
          >
            {strings.thanks.thankedLine(volunteerName)}
          </Text>
        </Animated.View>
      ) : null}

      {!settled ? (
        <Animated.View style={buttonStyle}>
          <Button
            label={
              sending
                ? strings.thanks.thanking
                : strings.thanks.thankPerson(volunteerName)
            }
            onPress={() => void onThank()}
            disabled={sending}
          />
          {error ? (
            <Text variant="secondary" tone="sos" className="mt-2 text-center">
              {strings.system.errorBody}
            </Text>
          ) : null}
        </Animated.View>
      ) : null}
    </View>
  );
}
