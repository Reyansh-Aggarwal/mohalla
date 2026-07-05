/**
 * EditNameSheet — a small bottom sheet to edit the current user's name.
 *
 * Same floating-layer pattern as the volunteer ManageCaseSheet (Modal + scrim
 * fade + sheet slide, asymmetric enter/exit, reduced-motion aware). Saves via
 * `updateCurrentUser({ name })`; the profile's live current-user stream picks up
 * the new name, so we just close on success.
 *
 * Motion (named — animation-vocabulary): **sheet rise / sheet fall** — enters
 * with SlideInDown + scrim fade (standard), leaves snappier with SlideOutDown
 * (micro). Reduced motion → fade only. The save button carries the shared 0.97
 * press feedback via the Button primitive.
 */

import { useCallback, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  TextInput,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
  useReducedMotion,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button, Text } from "@/ui";
import { colors, fonts, inkAlpha, radius, type as typeScale } from "@/ui/tokens";
import { useRepository } from "@/data";
import { strings } from "@/lib/strings";

export type EditNameSheetProps = {
  /** The name to seed the field with. */
  initialName: string;
  onClose: () => void;
};

export function EditNameSheet({
  initialName,
  onClose,
}: EditNameSheetProps): React.JSX.Element {
  const repo = useRepository();
  const reduceMotion = useReducedMotion();

  const [name, setName] = useState(initialName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  const trimmed = name.trim();
  const canSave = trimmed.length > 0 && !saving;

  const save = useCallback(async () => {
    if (trimmed.length === 0) return;
    setSaving(true);
    setError(false);
    try {
      await repo.updateCurrentUser({ name: trimmed });
      onClose(); // the live stream picks up the new name
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }, [repo, trimmed, onClose]);

  return (
    <Modal transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      {/* Scrim — tap to dismiss. */}
      <Animated.View
        entering={FadeIn.duration(250)}
        exiting={FadeOut.duration(150)}
        style={{ flex: 1, backgroundColor: "rgba(31,36,55,0.32)" }}
      >
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel={strings.profile.cancel} />
      </Animated.View>

      {/* Sheet — floating layer, top-rounded. */}
      <Animated.View
        entering={reduceMotion ? FadeIn.duration(250) : SlideInDown.duration(250)}
        exiting={reduceMotion ? FadeOut.duration(150) : SlideOutDown.duration(150)}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: colors.whitewash,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          shadowColor: colors.ink,
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.12,
          shadowRadius: 16,
          elevation: 8,
        }}
      >
        <SafeAreaView edges={["bottom"]}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <View style={{ padding: 20 }}>
              {/* Grab handle. */}
              <View className="items-center mb-4">
                <View
                  style={{
                    width: 40,
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: "rgba(31,36,55,0.14)",
                  }}
                />
              </View>

              <Text variant="title">{strings.profile.nameSheetTitle}</Text>

              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={strings.profile.namePlaceholder}
                placeholderTextColor={inkAlpha.muted}
                autoFocus
                accessibilityLabel={strings.profile.nameSheetTitle}
                style={{
                  marginTop: 16,
                  borderRadius: radius.input,
                  borderWidth: 1,
                  borderColor: inkAlpha.border,
                  backgroundColor: colors.whitewash,
                  paddingHorizontal: 14,
                  height: 52,
                  fontFamily: fonts.body,
                  fontSize: typeScale.body,
                  color: colors.ink,
                }}
              />

              {error ? (
                <Text variant="secondary" tone="sos" className="mt-3">
                  {strings.profile.nameError}
                </Text>
              ) : trimmed.length === 0 ? (
                <Text variant="caption" tone="muted" className="mt-3">
                  {strings.profile.nameEmpty}
                </Text>
              ) : null}

              <View className="mt-5">
                <Button
                  label={saving ? strings.profile.savingName : strings.profile.saveName}
                  onPress={() => void save()}
                  disabled={!canSave}
                />
              </View>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Animated.View>
    </Modal>
  );
}
