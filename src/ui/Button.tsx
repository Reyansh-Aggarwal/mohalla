import { useCallback } from "react";
import { Pressable, type PressableProps, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  Easing,
  useReducedMotion,
} from "react-native-reanimated";
import { Text } from "./Text";
import { fonts, motion, radius } from "./tokens";

/**
 * Button variants. Only `primary` uses marigold — the "one primary action per
 * screen" rule (CLAUDE.md) is a usage discipline, enforced by convention.
 *
 * - primary   marigold fill, ink label — the single CTA per screen
 * - secondary indigo-tinted, indigo label — supporting actions
 * - ghost     transparent, ink label — low-emphasis / tertiary
 */
export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "md" | "lg";

const easeOut = Easing.bezier(...motion.easeOut);

const VARIANT: Record<
  ButtonVariant,
  { container: string; labelTone: "ink" | "indigo" }
> = {
  primary: { container: "bg-marigold", labelTone: "ink" },
  secondary: { container: "bg-indigo/10", labelTone: "indigo" },
  ghost: { container: "bg-transparent", labelTone: "indigo" },
};

const SIZE: Record<ButtonSize, string> = {
  md: "h-11 px-4",
  lg: "h-14 px-6",
};

export type ButtonProps = Omit<PressableProps, "children" | "style"> & {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Optional leading icon element (rendered before the label). */
  icon?: React.ReactNode;
  fullWidth?: boolean;
  className?: string;
};

export function Button({
  label,
  variant = "primary",
  size = "lg",
  icon,
  fullWidth = true,
  disabled = false,
  className,
  onPressIn,
  onPressOut,
  ...rest
}: ButtonProps): React.JSX.Element {
  const scale = useSharedValue(1);
  const reduceMotion = useReducedMotion();
  const spec = VARIANT[variant];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = useCallback<NonNullable<PressableProps["onPressIn"]>>(
    (e) => {
      // Instant, subtle press feedback — the button feels heard.
      scale.value = reduceMotion
        ? 1
        : withTiming(0.97, {
            duration: motion.duration.micro,
            easing: easeOut,
          });
      onPressIn?.(e);
    },
    [onPressIn, reduceMotion, scale],
  );

  const handlePressOut = useCallback<NonNullable<PressableProps["onPressOut"]>>(
    (e) => {
      scale.value = withTiming(1, {
        duration: motion.duration.micro,
        easing: easeOut,
      });
      onPressOut?.(e);
    },
    [onPressOut, scale],
  );

  return (
    <Animated.View
      style={[animatedStyle, fullWidth ? undefined : { alignSelf: "flex-start" }]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: disabled ?? false }}
        disabled={disabled}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={{ borderRadius: radius.input }}
        className={[
          "flex-row items-center justify-center",
          SIZE[size],
          spec.container,
          disabled ? "opacity-40" : "",
          className ?? "",
        ]
          .filter(Boolean)
          .join(" ")}
        {...rest}
      >
        {icon ? <View className="mr-2">{icon}</View> : null}
        <Text
          variant="body"
          tone={spec.labelTone}
          style={{ fontFamily: fonts.bodySemibold }}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
