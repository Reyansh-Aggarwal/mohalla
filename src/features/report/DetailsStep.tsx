/**
 * Step 4 — Details. A multiline description and the anonymous toggle. One
 * screen, no scroll — the parent wraps the flow in a KeyboardAvoidingView so the
 * field stays visible above the keyboard.
 *
 * The anonymous toggle defaults off; flipping it on reveals one caption line
 * explaining what it means (name stays off, case still reaches volunteers).
 */

import { TextInput, View } from "react-native";

import { Text, Toggle } from "@/ui";
import { colors, fonts, inkAlpha, radius, type as typeScale } from "@/ui/tokens";
import { strings } from "@/lib/strings";

export type DetailsStepProps = {
  description: string;
  anonymous: boolean;
  onChangeDescription: (text: string) => void;
  onChangeAnonymous: (value: boolean) => void;
};

export function DetailsStep({
  description,
  anonymous,
  onChangeDescription,
  onChangeAnonymous,
}: DetailsStepProps): React.JSX.Element {
  return (
    <View className="flex-1">
      <Text variant="title">{strings.report.descriptionPrompt}</Text>

      <TextInput
        value={description}
        onChangeText={onChangeDescription}
        placeholder={strings.report.descriptionPlaceholder}
        placeholderTextColor={inkAlpha.muted}
        multiline
        textAlignVertical="top"
        style={{
          marginTop: 16,
          minHeight: 120,
          borderRadius: radius.input,
          borderWidth: 1,
          borderColor: inkAlpha.border,
          backgroundColor: colors.whitewash,
          paddingHorizontal: 14,
          paddingVertical: 12,
          fontFamily: fonts.body,
          fontSize: typeScale.body,
          lineHeight: Math.round(typeScale.body * 1.4),
          color: colors.ink,
        }}
      />

      {/* Anonymous toggle. */}
      <View
        className="mt-6 flex-row items-center justify-between rounded-card p-4"
        style={{ borderWidth: 1, borderColor: inkAlpha.border }}
      >
        <View className="flex-1 mr-4">
          <Text variant="section">{strings.report.anonymousToggle}</Text>
          {anonymous ? (
            <Text variant="secondary" tone="secondary" className="mt-1">
              {strings.report.anonymousHint}
            </Text>
          ) : null}
        </View>
        <Toggle
          value={anonymous}
          onChange={onChangeAnonymous}
          accessibilityLabel={strings.report.anonymousToggle}
        />
      </View>
    </View>
  );
}
