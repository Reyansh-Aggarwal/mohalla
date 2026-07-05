/**
 * Direction-aware transition wrapper for the report steps.
 *
 * Motion (named before built — animation-vocabulary): a **direction-aware
 * transition**. Going forward, the new step slides in from the right; going
 * back, from the left. Built on Reanimated's SlideIn layout animators (which
 * combine a translateX with a fade), 250ms standard, strong ease-out — entrances
 * feel responsive. Exit is a quick fade (micro) so the two steps never linger on
 * screen together (asymmetric, per the timing rule).
 *
 * Only transform + opacity animate (GPU). Reanimated's layout animators honour
 * the OS reduced-motion setting, degrading to a plain fade with no travel, so we
 * don't branch by hand.
 *
 * The caller re-keys this on the step id; a changed key remounts the child,
 * which fires the enter/exit.
 */

import Animated, {
  Easing,
  FadeOut,
  SlideInLeft,
  SlideInRight,
} from "react-native-reanimated";

import { motion } from "@/ui/tokens";

const easeOut = Easing.bezier(...motion.easeOut);

export type StepShellProps = {
  /** Unique per step — drives the remount that fires the transition. */
  stepKey: string;
  /** +1 forward, −1 back — picks the slide direction. */
  direction: 1 | -1;
  children: React.ReactNode;
};

export function StepShell({
  stepKey,
  direction,
  children,
}: StepShellProps): React.JSX.Element {
  const entering = (
    direction === 1 ? SlideInRight : SlideInLeft
  )
    .duration(motion.duration.standard)
    .easing(easeOut);

  return (
    <Animated.View
      key={stepKey}
      entering={entering}
      exiting={FadeOut.duration(motion.duration.micro)}
      style={{ flex: 1 }}
    >
      {children}
    </Animated.View>
  );
}
