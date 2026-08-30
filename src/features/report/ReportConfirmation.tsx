/**
 * The confirmation payoff — where the reporter learns their 20 seconds mattered.
 *
 * Motion (named before built — animation-vocabulary):
 *  - **Bloom** (one-shot Pulse): a single soft marigold radial glow expands once
 *    behind the mark and fades — the sanctioned celebration use of marigold
 *    (CLAUDE.md). Never loops.
 *  - **Scale-in** checkmark: the tick draws in on the token spring (gentle, no
 *    wobble — damping 18), from scale 0.6 (never 0 — nothing appears from
 *    nothing), paired with a fade.
 *  - **Typewriter** case id: the assigned MOH-#### id reveals character by
 *    character in mono — "your report is now data on the map".
 *  - The **Continuity transition** to the map: after a beat, `onSettled` fires so
 *    the parent dismisses the modal; the map's pin-drop then fires on the same
 *    case (its useMapCases detects the new id). Orchestrated so the dismiss lands
 *    as the pin drops — one continuous event.
 *
 * Reduced motion: the bloom and travel drop to calm fades; the id fades in whole
 * (no per-character reveal); timing still hands off to the map. Transform +
 * opacity only (GPU).
 */

import { useEffect, useState } from "react";
import { View, type TextStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { CaseIdStamp, Text } from "@/ui";
import { colors, fonts, motion, type as typeScale } from "@/ui/tokens";
import { strings } from "@/lib/strings";

const easeOut = Easing.bezier(...motion.easeOut);

/** Per-character reveal cadence for the typewriter id. */
const TYPE_STEP_MS = 45;
/** The typewriter starts after this delay (so the id lands after the check). */
const TYPE_START_MS = motion.duration.standard;
/** A comfortable beat after the last character lands before we hand off — so
 *  the reader sees the whole "… is now on the map." line settled, never cut
 *  off mid-type. */
const SETTLE_MS = 500;

/**
 * How long the confirmation holds before handing off to the map, derived from
 * the actual type-on duration so the hold always outlasts the typewriter
 * (previously a fixed 1400ms could end ~65ms before a 27-char id finished).
 * Reduced motion shows the id whole, so only the settle beat applies.
 */
function holdFor(idLineLength: number, reduceMotion: boolean): number {
  if (reduceMotion) return motion.duration.standard + SETTLE_MS;
  return TYPE_START_MS + idLineLength * TYPE_STEP_MS + SETTLE_MS;
}

export type ReportConfirmationProps = {
  /** The freshly minted case id (e.g. "MOH-0042"). */
  caseId: string;
  /** Fired once the moment has landed — the parent dismisses to the map. */
  onSettled: () => void;
};

export function ReportConfirmation({
  caseId,
  onSettled,
}: ReportConfirmationProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();

  // ── Bloom (one-shot) + checkmark scale-in ────────────────────────────────
  const bloom = useSharedValue(0);
  const mark = useSharedValue(reduceMotion ? 1 : 0.6);
  const markOpacity = useSharedValue(0);
  const bodyOpacity = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      // Calm fades only — no travel, no radial bloom.
      markOpacity.value = withTiming(1, { duration: motion.duration.standard });
      bodyOpacity.value = withDelay(
        120,
        withTiming(1, { duration: motion.duration.standard }),
      );
    } else {
      // The bloom expands once then settles at 0 opacity (never repeats).
      bloom.value = withTiming(1, {
        duration: motion.duration.signature,
        easing: easeOut,
      });
      markOpacity.value = withTiming(1, {
        duration: motion.duration.micro,
        easing: easeOut,
      });
      mark.value = withDelay(60, withSpring(1, motion.spring));
      bodyOpacity.value = withDelay(
        motion.duration.standard,
        withTiming(1, { duration: motion.duration.standard, easing: easeOut }),
      );
    }

    // Hand off to the map after the moment has landed — the dismiss is timed to
    // the end of the confirmation so the map lands as the pin drops (one
    // continuous event). The hold is derived from the typewriter length so it
    // always outlasts the type-on plus a settle beat (a scripted celebration,
    // not an interruptible gesture).
    const hold = holdFor(strings.report.confirmIdLine(caseId).length, reduceMotion);
    const handoff = setTimeout(onSettled, hold);
    return () => clearTimeout(handoff);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bloomStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.4 + bloom.value * 1.6 }],
    // Peak, then fade to nothing — a breath of marigold, not a flash.
    opacity: (1 - bloom.value) * 0.5,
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
    <View className="flex-1 items-center justify-center px-8">
      {/* Bloom + checkmark disc. */}
      <View style={{ alignItems: "center", justifyContent: "center" }}>
        <Animated.View
          style={[
            {
              position: "absolute",
              width: 132,
              height: 132,
              borderRadius: 66,
              backgroundColor: colors.marigold,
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
              backgroundColor: colors.marigold,
              alignItems: "center",
              justifyContent: "center",
            },
            markStyle,
          ]}
        >
          <CheckMark />
        </Animated.View>
      </View>

      {/* Copy: kicker in display, the mono id typing in, then the body line. */}
      <Animated.View style={[{ alignItems: "center", marginTop: 28 }, bodyStyle]}>
        <Text variant="display" tone="ink" className="text-center">
          {strings.report.confirmKicker}
        </Text>
        <TypedId caseId={caseId} reduceMotion={reduceMotion} />
        <Text
          variant="secondary"
          tone="secondary"
          className="mt-3 text-center"
          style={{ maxWidth: 300 }}
        >
          {strings.report.confirmBody}
        </Text>
      </Animated.View>
    </View>
  );
}

/**
 * The case id line, revealed character by character (typewriter). The id lands
 * first, in mono, so "MOH-0042 is now on the map." reads as the data becoming
 * real. Reduced motion shows the whole line at once.
 */
function TypedId({
  caseId,
  reduceMotion,
}: {
  caseId: string;
  reduceMotion: boolean;
}): React.JSX.Element {
  const full = strings.report.confirmIdLine(caseId);
  const [shown, setShown] = useState(reduceMotion ? full.length : 0);

  useEffect(() => {
    if (reduceMotion) return;
    // Start after the checkmark has settled so the id feels like it lands next.
    let i = 0;
    const start = setTimeout(() => {
      const tick = setInterval(() => {
        i += 1;
        setShown(i);
        if (i >= full.length) clearInterval(tick);
      }, TYPE_STEP_MS);
      // Store on the timeout closure so cleanup can clear the interval too.
      cleanup = () => clearInterval(tick);
    }, TYPE_START_MS);

    let cleanup = (): void => clearTimeout(start);
    return () => {
      clearTimeout(start);
      cleanup();
    };
  }, [full, reduceMotion]);

  // The typed line = the id, then " is now on the map.". The id is the artifact,
  // so it types *inside* the stamp; the trailing sentence stays plain mono. One
  // `shown` counter drives both, so the cadence (and holdFor timing) is unchanged.
  const idText: TextStyle = {
    fontFamily: fonts.monoMedium,
    fontSize: typeScale.body,
  };
  const shownId = full.slice(0, Math.min(shown, caseId.length));
  const shownTail = shown > caseId.length ? full.slice(caseId.length, shown) : "";

  return (
    <View className="mt-4 flex-row flex-wrap items-center justify-center">
      <CaseIdStamp caseId={caseId}>
        {/* Reserve the full id width (invisible sizer) so the chip never
            resizes as characters land; the visible slice overlays it. */}
        <View>
          <Text variant="mono" tone="secondary" style={[idText, { opacity: 0 }]}>
            {caseId}
          </Text>
          <Text
            variant="mono"
            tone="secondary"
            style={[idText, { position: "absolute", left: 0, top: 0 }]}
          >
            {shownId}
          </Text>
        </View>
      </CaseIdStamp>
      <Text variant="mono" tone="secondary" style={idText}>
        {shownTail}
      </Text>
    </View>
  );
}

function CheckMark(): React.JSX.Element {
  return (
    <Svg width={40} height={40} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 12.5 10.5 17 18 8"
        stroke={colors.ink}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
