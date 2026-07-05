/**
 * OfflineNotice — the app's shared, first-class offline state (prompt.md:
 * empty / loading / error / offline, in-voice). One quiet component, reused on
 * every data-backed screen, so "you're offline" always reads the same way.
 *
 * Design (CLAUDE.md + emil-design-eng): a calm hairline banner on the surface,
 * not an alarm — surfaces stay quiet, colour means something happened, and being
 * offline isn't an error to apologise for. A small muted ink dot, the direct
 * "you're offline" line, and the reassuring "we'll sync the moment you're back".
 * It sits *above* a screen's live content (stale-but-usable data stays visible),
 * matching how good offline UIs degrade rather than blank out.
 *
 * Motion: a single soft **fade + settle** in (250ms ease-out entrance), quicker
 * fade out (150ms) — asymmetric, transform + opacity only, via Reanimated's
 * layout animators (which honour OS reduced motion; they degrade to a plain
 * fade). It appears/leaves rarely, so a gentle entrance is warranted.
 */

import { View } from "react-native";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";

import { Text } from "./Text";
import { colors, inkAlpha, motion, radius } from "./tokens";
import { strings } from "@/lib/strings";

export type OfflineNoticeProps = {
  /** Extra top margin (e.g. to clear a header). Off the 4pt scale. */
  className?: string;
};

export function OfflineNotice({ className }: OfflineNoticeProps): React.JSX.Element {
  return (
    <Animated.View
      entering={FadeInDown.duration(motion.duration.standard).withInitialValues({
        transform: [{ translateY: -6 }],
      })}
      exiting={FadeOut.duration(motion.duration.micro)}
      className={className}
      accessibilityRole="alert"
      accessibilityLabel={`${strings.system.offlineTitle}. ${strings.system.offlineBody}`}
    >
      <View
        className="flex-row items-center px-3 py-2.5"
        style={{
          borderRadius: radius.input,
          borderWidth: 1,
          borderColor: inkAlpha.border,
          backgroundColor: colors.whitewash,
        }}
      >
        <View
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            marginRight: 10,
            backgroundColor: inkAlpha.muted,
          }}
        />
        <View className="flex-1">
          <Text variant="secondary" tone="ink">
            {strings.system.offlineTitle}
          </Text>
          <Text variant="caption" tone="muted" className="mt-0.5">
            {strings.system.offlineBody}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}
