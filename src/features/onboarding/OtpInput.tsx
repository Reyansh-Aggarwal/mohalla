/**
 * OtpInput — six mono digit cells backed by a single hidden text field.
 *
 * A real OTP field on mobile is one input under the hood (so paste + the OS
 * autofill work); the six "cells" are just a display of its value. Tapping
 * anywhere focuses the hidden field. The active cell wears an indigo hairline
 * (colour means "here"); filled cells show the digit in mono — data feels like
 * data (CLAUDE.md).
 *
 * No entrance motion — it's a field you type into, not a moment. The only feel
 * is the caret cell's border, which is a state, not an animation.
 */

import { useCallback, useRef } from "react";
import { Pressable, TextInput, View } from "react-native";

import { Text } from "@/ui";
import { colors, fonts, inkAlpha, radius } from "@/ui/tokens";

export const OTP_LENGTH = 6;

export type OtpInputProps = {
  value: string;
  onChange: (next: string) => void;
  /** Fired when all six digits are entered (parent may auto-advance). */
  onComplete?: (value: string) => void;
  accessibilityLabel: string;
};

export function OtpInput({
  value,
  onChange,
  onComplete,
  accessibilityLabel,
}: OtpInputProps): React.JSX.Element {
  const inputRef = useRef<TextInput>(null);

  const focus = useCallback(() => inputRef.current?.focus(), []);

  const handleChange = useCallback(
    (raw: string) => {
      const digits = raw.replace(/\D/g, "").slice(0, OTP_LENGTH);
      onChange(digits);
      if (digits.length === OTP_LENGTH) onComplete?.(digits);
    },
    [onChange, onComplete],
  );

  // The active cell is the first empty one (or none when full).
  const activeIndex = value.length < OTP_LENGTH ? value.length : -1;

  return (
    <Pressable onPress={focus} accessibilityLabel={accessibilityLabel}>
      <View className="flex-row" style={{ gap: 8 }}>
        {Array.from({ length: OTP_LENGTH }).map((_, i) => {
          const char = value[i] ?? "";
          const active = i === activeIndex;
          return (
            <View
              key={i}
              style={{
                flex: 1,
                height: 56,
                borderRadius: radius.input,
                borderWidth: active ? 2 : 1,
                borderColor: active ? colors.indigo : inkAlpha.border,
                backgroundColor: colors.whitewash,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text variant="mono" tone="ink" style={{ fontFamily: fonts.monoMedium, fontSize: 22 }}>
                {char}
              </Text>
            </View>
          );
        })}
      </View>

      {/* The real field, visually hidden but focusable + OS-autofill capable. */}
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChange}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={OTP_LENGTH}
        accessibilityLabel={accessibilityLabel}
        autoFocus
        style={{
          position: "absolute",
          opacity: 0,
          width: "100%",
          height: 56,
        }}
      />
    </Pressable>
  );
}
