/**
 * Step 1 — Media. Capture a photo or pick from the library; 1–4 photos, at
 * least one required to move on (skipping media is only allowed on the SOS
 * path). Thumbnails show what's been added, each removable.
 *
 * Permission denials surface as an in-voice card with an "Open settings" hint
 * (see useMediaCapture) rather than a system alert — the app talks like a
 * neighbour, not the OS.
 */

import { Image, Pressable, View } from "react-native";

import { Button, Card, Text } from "@/ui";
import { radius } from "@/ui/tokens";
import { strings } from "@/lib/strings";
import type { MediaAsset } from "@/data";
import { useMediaCapture } from "./useMediaCapture";

const MAX_PHOTOS = 4;

export type MediaStepProps = {
  media: MediaAsset[];
  onChange: (media: MediaAsset[]) => void;
};

export function MediaStep({ media, onChange }: MediaStepProps): React.JSX.Element {
  const capture = useMediaCapture();
  const atLimit = media.length >= MAX_PHOTOS;

  const add = async (fn: () => Promise<MediaAsset | null>): Promise<void> => {
    if (atLimit) return;
    const asset = await fn();
    if (asset) onChange([...media, asset]);
  };

  const removeAt = (index: number): void => {
    onChange(media.filter((_, i) => i !== index));
  };

  return (
    <View className="flex-1">
      <Text variant="title">{strings.report.capturePrompt}</Text>
      <Text variant="secondary" tone="secondary" className="mt-2">
        {strings.report.captureHint}
      </Text>

      {/* Thumbnails of added photos. */}
      {media.length > 0 ? (
        <View className="flex-row flex-wrap mt-5" style={{ gap: 12 }}>
          {media.map((asset, i) => (
            <View
              key={`${asset.uri}-${i}`}
              style={{
                width: 88,
                height: 88,
                borderRadius: radius.input,
                overflow: "hidden",
              }}
            >
              <Image
                source={{ uri: asset.uri }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={strings.report.removePhoto}
                onPress={() => removeAt(i)}
                hitSlop={8}
                style={{
                  position: "absolute",
                  top: 4,
                  right: 4,
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "rgba(31,36,55,0.72)",
                }}
              >
                <Text variant="caption" tone="onColor">
                  ×
                </Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      {/* Permission denial, in-voice. */}
      {capture.denial ? (
        <Card className="mt-5 border-sos/20" style={{ backgroundColor: "rgba(217,59,59,0.06)" }}>
          <Text variant="secondary" tone="ink">
            {capture.denial.message}
          </Text>
          {capture.denial.canOpenSettings ? (
            <Text
              variant="caption"
              tone="indigo"
              onPress={capture.openSettings}
              accessibilityRole="button"
              className="mt-2"
            >
              {strings.report.openSettings}
            </Text>
          ) : null}
        </Card>
      ) : null}

      {/* Capture actions. Take-photo is the primary; library is supporting. */}
      <View className="mt-6" style={{ gap: 12 }}>
        <Button
          label={media.length > 0 ? strings.report.addAnother : strings.report.takePhoto}
          onPress={() => void add(capture.takePhoto)}
          disabled={atLimit}
        />
        <Button
          label={strings.report.pickFromLibrary}
          variant="secondary"
          onPress={() => void add(capture.pickPhoto)}
          disabled={atLimit}
        />
      </View>

      {media.length > 0 ? (
        <Text variant="caption" tone="muted" className="mt-3 text-center">
          {strings.report.photoCount(media.length)}
        </Text>
      ) : null}
    </View>
  );
}
