/**
 * Camera + library capture for the report flow, with permission handling in the
 * branded voice.
 *
 * Both paths return a `MediaAsset` (the domain shape) so the caller only ever
 * appends to the draft's `media[]`. Permission denials surface as an in-voice
 * error string plus a `settings` flag so the UI can offer "Open settings"
 * (deep-linking to the OS settings via expo-linking, which is already a dep).
 *
 * We compress on pick (quality 0.6, no base64) so the "upload" stays light —
 * the brief asks to compress before upload; even against the mock this keeps
 * the asset uris small.
 */

import { useCallback, useState } from "react";
import { Linking, Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Camera } from "expo-camera";

import type { MediaAsset } from "@/data";
import { strings } from "@/lib/strings";

/** Which permission blocked us, so the caller shows the right copy. */
export type MediaDenial = {
  message: string;
  /** True when the block is permanent (user must change it in OS settings). */
  canOpenSettings: boolean;
};

export type MediaCapture = {
  /** Take a photo with the camera. Returns the asset, or null if cancelled. */
  takePhoto: () => Promise<MediaAsset | null>;
  /** Pick a photo from the library. Returns the asset, or null if cancelled. */
  pickPhoto: () => Promise<MediaAsset | null>;
  /** The most recent permission denial, or null. */
  denial: MediaDenial | null;
  /** Clear a shown denial (e.g. when the user dismisses it). */
  clearDenial: () => void;
  /** Open the OS settings for this app. */
  openSettings: () => void;
};

const PICKER_OPTS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  quality: 0.6,
  allowsMultipleSelection: false,
};

/** Map a picker/camera result to our domain asset (photos only for now). */
function toAsset(
  result: ImagePicker.ImagePickerResult,
): MediaAsset | null {
  if (result.canceled) return null;
  const first = result.assets[0];
  if (!first) return null;
  return { kind: "photo", uri: first.uri };
}

export function useMediaCapture(): MediaCapture {
  const [denial, setDenial] = useState<MediaDenial | null>(null);

  const clearDenial = useCallback(() => setDenial(null), []);

  const openSettings = useCallback(() => {
    void Linking.openSettings();
  }, []);

  const takePhoto = useCallback<MediaCapture["takePhoto"]>(async () => {
    const perm = await Camera.requestCameraPermissionsAsync();
    if (!perm.granted) {
      setDenial({
        message: strings.report.cameraDenied,
        // `canAskAgain` false means the OS won't prompt again — settings only.
        canOpenSettings: !perm.canAskAgain || Platform.OS === "ios",
      });
      return null;
    }
    setDenial(null);
    const result = await ImagePicker.launchCameraAsync(PICKER_OPTS);
    return toAsset(result);
  }, []);

  const pickPhoto = useCallback<MediaCapture["pickPhoto"]>(async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setDenial({
        message: strings.report.libraryDenied,
        canOpenSettings: !perm.canAskAgain || Platform.OS === "ios",
      });
      return null;
    }
    setDenial(null);
    const result = await ImagePicker.launchImageLibraryAsync(PICKER_OPTS);
    return toAsset(result);
  }, []);

  return { takePhoto, pickPhoto, denial, clearDenial, openSettings };
}
