/**
 * PersonCard — a compact person row for the case detail (the reporter, or the
 * volunteer who claimed the case).
 *
 * A monogram avatar (first initial) on a quiet tinted disc, the name, and a
 * supporting line. For a volunteer the disc + supporting line lean indigo —
 * "volunteer identity" (CLAUDE.md). For the reporter it stays neutral ink. No
 * animation: this is static content on a page you've already navigated to.
 */

import { View } from "react-native";

import { Text } from "@/ui";
import { colors, fonts } from "@/ui/tokens";
import type { User } from "@/data";

export type PersonCardProps = {
  /** The resolved user, or null (renders the anonymous/placeholder line). */
  user: User | null;
  /** Line shown under the name (role, verification, or anonymity note). */
  supporting: string;
  /** Lean the avatar + supporting line indigo (volunteer identity). */
  volunteer?: boolean;
  /** Name to show when `user` is null (e.g. "Reported anonymously"). */
  placeholderName?: string;
};

function initial(name: string): string {
  const ch = name.trim().charAt(0);
  return ch ? ch.toUpperCase() : "·";
}

export function PersonCard({
  user,
  supporting,
  volunteer = false,
  placeholderName,
}: PersonCardProps): React.JSX.Element {
  const name = user?.name ?? placeholderName ?? "";
  const discBg = volunteer ? "rgba(52,81,143,0.10)" : "rgba(31,36,55,0.06)";
  const discFg = volunteer ? colors.indigo : colors.ink;

  return (
    <View className="flex-row items-center">
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: discBg,
          alignItems: "center",
          justifyContent: "center",
          marginRight: 12,
        }}
      >
        <Text
          variant="body"
          style={{ fontFamily: fonts.bodySemibold, color: discFg }}
        >
          {user ? initial(name) : "·"}
        </Text>
      </View>
      <View className="flex-1">
        {name ? (
          <Text variant="body" style={{ fontFamily: fonts.bodyMedium }}>
            {name}
          </Text>
        ) : null}
        <Text
          variant="secondary"
          tone={volunteer ? "indigo" : "secondary"}
          className={name ? "mt-0.5" : ""}
        >
          {supporting}
        </Text>
      </View>
    </View>
  );
}
