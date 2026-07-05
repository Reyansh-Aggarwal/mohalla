/**
 * StatusTimeline — the centerpiece of the case detail screen.
 *
 * A vertical rail of the three lifecycle stops: reported → acknowledged →
 * resolved. Status colours appear ONLY as status (CLAUDE.md):
 * reported=marigold, acknowledged=indigo, resolved=neem. The rail is a quiet
 * ink/8% hairline; a coloured fill sweeps up it to the current status, and each
 * reached node pops in as the sweep passes it.
 *
 * Motion (named before built — animation-vocabulary):
 *  - **Fill sweep**: a coloured overlay on the rail grows from the top down to
 *    the current stop. Driven by `scaleY` with `transformOrigin` top (a
 *    transform, GPU — never an animated height, which would thrash layout). The
 *    sweep runs on mount to the current status, and again on a live status
 *    change (it extends to the new stop). Ease-out, standard duration, staged so
 *    each segment lands as its node pops.
 *  - **Node pop**: each reached node's filled dot scales 0.6→1 (never from 0)
 *    on the token spring, paired with opacity, timed to when the sweep reaches
 *    it. Unreached nodes stay as a hollow hairline ring.
 *  - **Reduced motion**: the whole thing snaps — fill at its final scale, dots
 *    at their final state, no sweep, no pop. `useReducedMotion` gate.
 *
 * Transform + opacity only. The fill colour is the *current* status colour, so
 * the rail reads as "how far this case has come, in its status colour".
 */

import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { Text } from "@/ui";
import { colors, fonts, motion, type as typeScale } from "@/ui/tokens";
import type { Case, CaseStatus, CaseStatusEvent } from "@/data";
import { strings } from "@/lib/strings";
import { absoluteDateTime } from "@/lib/time";

const easeOut = Easing.bezier(...motion.easeOut);

/** The three lifecycle stops, in order. */
const STOPS: readonly CaseStatus[] = ["reported", "acknowledged", "resolved"];

const STOP_COLOR: Record<CaseStatus, string> = {
  reported: colors.marigold,
  acknowledged: colors.indigo,
  resolved: colors.neem,
};

const STOP_LABEL: Record<CaseStatus, string> = {
  reported: strings.status.reported,
  acknowledged: strings.status.acknowledged,
  resolved: strings.status.resolved,
};

const STOP_CAPTION: Record<CaseStatus, string> = {
  reported: strings.timeline.reported,
  acknowledged: strings.timeline.acknowledged,
  resolved: strings.timeline.resolved,
};

/** Layout constants (kept in one place so the rail + dots line up exactly). */
const NODE = 22; // dot diameter
const ROW_GAP = 24; // vertical gap between rows (space-6)
const ROW_MIN_H = 56; // min height of a row's content
const RAIL_W = 2;

/** Index of the case's current status in STOPS (0..2). */
function currentIndex(status: CaseStatus): number {
  const i = STOPS.indexOf(status);
  return i < 0 ? 0 : i;
}

/** The status event for a given stop, if the case has reached it. */
function eventFor(
  events: readonly CaseStatusEvent[],
  status: CaseStatus,
): CaseStatusEvent | null {
  // Last event of that status (defensive against duplicates).
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const e = events[i];
    if (e && e.status === status) return e;
  }
  return null;
}

export type StatusTimelineProps = {
  case: Case;
};

export function StatusTimeline({ case: c }: StatusTimelineProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const reached = currentIndex(c.status);

  return (
    <View accessibilityRole="summary" accessibilityLabel={STOP_LABEL[c.status]}>
      {STOPS.map((stop, i) => {
        const isReached = i <= reached;
        const isCurrent = i === reached;
        const ev = eventFor(c.statusEvents, stop);
        const isLast = i === STOPS.length - 1;
        return (
          <TimelineRow
            key={stop}
            stop={stop}
            index={i}
            isReached={isReached}
            isCurrent={isCurrent}
            isLast={isLast}
            event={ev}
            fillColor={STOP_COLOR[c.status]}
            fillTargetForRow={
              // How much of *this* row's connector the sweep should fill.
              // Rows below the reached index fill fully; the reached row's
              // connector (to the next stop) fills only if there's a next
              // reached stop, which there isn't at the frontier — so 0.
              i < reached ? 1 : 0
            }
            reduceMotion={reduceMotion}
            // Stagger the pops so they land in sequence as the sweep passes.
            popDelay={reduceMotion ? 0 : i * (motion.duration.standard * 0.55)}
            sweepDelay={reduceMotion ? 0 : i * (motion.duration.standard * 0.55)}
          />
        );
      })}
    </View>
  );
}

type TimelineRowProps = {
  stop: CaseStatus;
  index: number;
  isReached: boolean;
  isCurrent: boolean;
  isLast: boolean;
  event: CaseStatusEvent | null;
  fillColor: string;
  fillTargetForRow: number;
  reduceMotion: boolean;
  popDelay: number;
  sweepDelay: number;
};

function TimelineRow({
  stop,
  isReached,
  isCurrent,
  isLast,
  event,
  fillColor,
  fillTargetForRow,
  reduceMotion,
  popDelay,
  sweepDelay,
}: TimelineRowProps): React.JSX.Element {
  const stopColor = STOP_COLOR[stop];

  // ── Node pop: filled dot scales 0.6→1 (never 0) + fades in, on the spring.
  const dotScale = useSharedValue(reduceMotion ? 1 : isReached ? 0.6 : 1);
  const dotOpacity = useSharedValue(reduceMotion ? 1 : isReached ? 0 : 1);

  // ── Fill sweep: the connector below this node fills via scaleY (origin top).
  const fill = useSharedValue(reduceMotion ? fillTargetForRow : 0);

  useEffect(() => {
    if (reduceMotion) {
      dotScale.value = 1;
      dotOpacity.value = 1;
      fill.value = fillTargetForRow;
      return;
    }
    if (isReached) {
      dotOpacity.value = withDelay(
        popDelay,
        withTiming(1, { duration: motion.duration.micro, easing: easeOut }),
      );
      dotScale.value = withDelay(popDelay, withSpring(1, motion.spring));
    } else {
      // Unreached stays hollow/quiet — no pop.
      dotScale.value = withTiming(1, { duration: motion.duration.micro });
      dotOpacity.value = withTiming(1, { duration: motion.duration.micro });
    }
    fill.value = withDelay(
      sweepDelay,
      withTiming(fillTargetForRow, {
        duration: motion.duration.standard,
        easing: easeOut,
      }),
    );
    // Re-run when the case advances (isReached / target changes) so a live
    // status change sweeps the newly-reached segment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReached, fillTargetForRow, reduceMotion]);

  const dotStyle = useAnimatedStyle(() => ({
    opacity: dotOpacity.value,
    transform: [{ scale: dotScale.value }],
  }));

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: fill.value }],
  }));

  return (
    <View style={{ flexDirection: "row" }}>
      {/* ── Rail column: the node + the connector track below it. ─────────── */}
      <View style={{ width: NODE, alignItems: "center" }}>
        {/* Node: hollow hairline ring; a filled coloured disc pops in when
            reached. */}
        <View
          style={{
            width: NODE,
            height: NODE,
            borderRadius: NODE / 2,
            borderWidth: RAIL_W,
            borderColor: isReached ? "transparent" : "rgba(31,36,55,0.16)",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "transparent",
          }}
        >
          {isReached ? (
            <Animated.View
              style={[
                {
                  width: NODE,
                  height: NODE,
                  borderRadius: NODE / 2,
                  backgroundColor: stopColor,
                  alignItems: "center",
                  justifyContent: "center",
                },
                dotStyle,
              ]}
            >
              {/* The current stop gets a small whitewash core so the "you are
                  here" node reads as a ring, not a solid blob. */}
              {isCurrent ? (
                <View
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: 3.5,
                    backgroundColor: colors.whitewash,
                  }}
                />
              ) : (
                <Check color={colors.whitewash} />
              )}
            </Animated.View>
          ) : null}
        </View>

        {/* Connector track (skipped on the last row). Quiet hairline base with
            a coloured fill that sweeps down via scaleY (origin top). */}
        {!isLast ? (
          <View
            style={{
              width: RAIL_W,
              flex: 1,
              minHeight: ROW_GAP,
              backgroundColor: "rgba(31,36,55,0.10)",
              marginTop: 2,
              marginBottom: 2,
              overflow: "hidden",
            }}
          >
            <Animated.View
              style={[
                {
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: 0,
                  bottom: 0,
                  backgroundColor: fillColor,
                  transformOrigin: "top",
                },
                fillStyle,
              ]}
            />
          </View>
        ) : null}
      </View>

      {/* ── Content column: label, caption/note, and the mono timestamp. ─── */}
      <View
        style={{
          flex: 1,
          marginLeft: 12,
          paddingBottom: isLast ? 0 : ROW_GAP,
          minHeight: isLast ? undefined : ROW_MIN_H,
        }}
      >
        <Text
          variant="section"
          tone={isReached ? "ink" : "muted"}
          style={{ fontFamily: fonts.bodySemibold }}
        >
          {STOP_LABEL[stop]}
        </Text>
        <Text
          variant="secondary"
          tone={isReached ? "secondary" : "muted"}
          className="mt-0.5"
        >
          {event?.note ?? STOP_CAPTION[stop]}
        </Text>
        {event ? (
          <Text
            variant="mono"
            tone="muted"
            className="mt-1"
            style={{ fontSize: typeScale.caption }}
          >
            {absoluteDateTime(event.timestamp)}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** Small check glyph inside a reached, non-current node. */
function Check({ color }: { color: string }): React.JSX.Element {
  return (
    <View
      style={{
        width: 10,
        height: 6,
        borderLeftWidth: 2,
        borderBottomWidth: 2,
        borderColor: color,
        transform: [{ rotate: "-45deg" }],
        marginTop: -2,
      }}
    />
  );
}
