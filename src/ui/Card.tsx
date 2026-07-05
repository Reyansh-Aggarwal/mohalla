import { View, type ViewProps } from "react-native";
import { radius } from "./tokens";

/**
 * Flat card: whitewash surface, radius 16, hairline ink/8% border. No shadow —
 * elevation is reserved for the floating layer (bottom sheet, SOS button).
 */
export type CardProps = ViewProps & {
  /** Inner padding step on the 4pt scale. Defaults to 16 (p-4). */
  padded?: boolean;
  className?: string;
};

export function Card({
  padded = true,
  className,
  style,
  children,
  ...rest
}: CardProps): React.JSX.Element {
  return (
    <View
      style={[{ borderRadius: radius.card }, style]}
      className={[
        "bg-whitewash border border-ink/8",
        padded ? "p-4" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </View>
  );
}
