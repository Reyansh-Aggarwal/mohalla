/**
 * ImpactStat — one quiet impact number. The value renders in the Bricolage
 * display face (big numbers), the label in body — data and its meaning, no
 * gamification, no badges.
 *
 * Motion (named — animation-vocabulary): a restrained **number ticker** — on
 * first mount the value counts up to its target over one standard beat, so the
 * tally feels earned rather than flashed. Reduced motion shows the final number
 * at once (no count). Cheap: a single JS interval driving a state number; only
 * runs once on mount. Restraint over delight — this is a quiet surface.
 */

import { useEffect, useState } from "react";
import { View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { Text } from "@/ui";
import { motion } from "@/ui/tokens";

export type ImpactStatProps = {
  value: number;
  label: string;
};

/** Frames for the count-up — kept low; this is a subtle beat, not a slot machine. */
const TICKS = 12;

export function ImpactStat({ value, label }: ImpactStatProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(reduceMotion || value === 0 ? value : 0);

  useEffect(() => {
    if (reduceMotion || value === 0) {
      setShown(value);
      return;
    }
    let frame = 0;
    const stepMs = Math.max(motion.duration.standard / TICKS, 16);
    const id = setInterval(() => {
      frame += 1;
      const next = Math.round((value * frame) / TICKS);
      setShown(next);
      if (frame >= TICKS) {
        setShown(value);
        clearInterval(id);
      }
    }, stepMs);
    return () => clearInterval(id);
  }, [value, reduceMotion]);

  return (
    // Group as one node so the screen reader reads "3 reports made" once, not
    // the ticking digits and the label separately.
    <View accessible accessibilityLabel={`${value} ${label}`}>
      <Text variant="display" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {shown}
      </Text>
      <Text
        variant="caption"
        tone="muted"
        className="mt-1"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {label}
      </Text>
    </View>
  );
}
