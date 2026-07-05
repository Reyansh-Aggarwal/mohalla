import { Pressable, View } from "react-native";
import { Text } from "./Text";
import { radius } from "./tokens";

/**
 * Pill chip — filter tags, category selectors. Quiet by default; `selected`
 * lifts it to an ink-tinted fill (color still means "something is chosen").
 */
export type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: React.ReactNode;
  className?: string;
};

export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  className,
}: ChipProps): React.JSX.Element {
  const body = (
    <View
      style={{ borderRadius: radius.pill }}
      className={[
        "flex-row items-center px-3 py-1.5 border",
        selected ? "bg-ink border-ink" : "bg-transparent border-ink/8",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {icon ? <View className="mr-1.5">{icon}</View> : null}
      <Text variant="caption" tone={selected ? "onColor" : "secondary"}>
        {label}
      </Text>
    </View>
  );

  if (!onPress) return body;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
    >
      {body}
    </Pressable>
  );
}
