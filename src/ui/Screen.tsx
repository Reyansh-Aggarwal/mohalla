import { View, ScrollView } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";
import { Text } from "./Text";

/**
 * Standard screen frame: whitewash surface, safe-area aware, with a branded
 * header (title in display face, optional subtitle). Placeholder screens in the
 * shell use this so the whole app reads as one branded surface. Feature phases
 * can drop `scroll` and compose their own body.
 */
export type ScreenProps = {
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
  /** Wrap body in a ScrollView. Defaults to true. */
  scroll?: boolean;
  /** Safe-area edges to inset. Defaults to top+bottom (tabs handle their own). */
  edges?: readonly Edge[];
};

export function Screen({
  title,
  subtitle,
  children,
  scroll = true,
  edges = ["top", "bottom"],
}: ScreenProps): React.JSX.Element {
  const header = (
    <View className="px-5 pt-4 pb-2">
      <Text variant="display">{title}</Text>
      {subtitle ? (
        <Text variant="body" tone="secondary" className="mt-1.5">
          {subtitle}
        </Text>
      ) : null}
    </View>
  );

  const body = (
    <>
      {header}
      <View className="px-5 pt-3 flex-1">{children}</View>
    </>
  );

  return (
    <SafeAreaView edges={edges} className="flex-1 bg-whitewash">
      {scroll ? (
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
        >
          {body}
        </ScrollView>
      ) : (
        body
      )}
    </SafeAreaView>
  );
}
