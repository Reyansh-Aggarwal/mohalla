/**
 * Step 3 — Location. Auto-fetches the device location (useLocationFetch), then
 * shows a small map preview in the same quiet style as home. The pin is fixed to
 * the centre of the preview and the user drags the map beneath it ("move map
 * under fixed pin") — a forgiving pattern that always yields a coordinate
 * without fiddly marker dragging.
 *
 * If the fix is denied or fails, the preview opens on the seeded neighbourhood
 * region and the flow still works: the user pans to the right spot. An editable
 * address line sits below, prefilled by a best-effort reverse geocode.
 *
 * The preview commits the centre coordinate on every pan settle
 * (`onRegionChangeComplete`), so the draft always holds what the user sees under
 * the pin.
 */

import { useCallback } from "react";
import { Platform, TextInput, View } from "react-native";
import MapView, { PROVIDER_DEFAULT, PROVIDER_GOOGLE, type Region } from "react-native-maps";

import { Text } from "@/ui";
import { colors, fonts, inkAlpha, radius, type as typeScale } from "@/ui/tokens";
import { strings } from "@/lib/strings";
import type { GeoLocation } from "@/data";
import { NEIGHBORHOOD_REGION, quietMapStyle } from "@/features/map";
import { CenterPin } from "./CenterPin";
import type { LocationPhase } from "./useLocationFetch";

const PROVIDER = Platform.OS === "android" ? PROVIDER_GOOGLE : PROVIDER_DEFAULT;

/** A tight window around the fetched point so the preview opens zoomed in. */
const PREVIEW_DELTA = 0.006;

export type LocationStepProps = {
  location: GeoLocation;
  phase: LocationPhase;
  onChange: (location: GeoLocation) => void;
  onRetry: () => void;
};

export function LocationStep({
  location,
  phase,
  onChange,
  onRetry,
}: LocationStepProps): React.JSX.Element {
  // The preview centres on the current coordinate; deltas stay tight so a pan is
  // a fine adjustment, not a continent-scale jump.
  const region: Region = {
    latitude: location.lat,
    longitude: location.lng,
    latitudeDelta: PREVIEW_DELTA,
    longitudeDelta: PREVIEW_DELTA,
  };

  const onRegionChangeComplete = useCallback(
    (next: Region) => {
      // Keep the address the user may have typed; the coordinate follows the pin.
      onChange({
        lat: next.latitude,
        lng: next.longitude,
        ...(location.address !== undefined ? { address: location.address } : {}),
      });
    },
    [onChange, location.address],
  );

  const onAddressChange = useCallback(
    (text: string) => {
      onChange({ ...location, address: text });
    },
    [onChange, location],
  );

  return (
    <View className="flex-1">
      <Text variant="title">{strings.report.locationPrompt}</Text>
      <Text variant="secondary" tone="secondary" className="mt-2">
        {phase === "denied"
          ? strings.report.locationManualHint
          : strings.report.locationEditHint}
      </Text>

      {/* Map preview with a fixed centre pin. */}
      <View
        className="mt-4"
        style={{
          height: 220,
          borderRadius: radius.card,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: inkAlpha.border,
        }}
      >
        <MapView
          provider={PROVIDER}
          style={{ flex: 1 }}
          initialRegion={region}
          customMapStyle={quietMapStyle}
          showsPointsOfInterests={false}
          showsCompass={false}
          toolbarEnabled={false}
          onRegionChangeComplete={onRegionChangeComplete}
        />
        {/* Fixed pin, centred over the map — the coordinate under it is the
            report location. pointerEvents none so pans pass through. */}
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CenterPin fetching={phase === "fetching"} />
        </View>
      </View>

      {phase === "fetching" ? (
        <Text variant="caption" tone="muted" className="mt-2">
          {strings.report.locationFetching}
        </Text>
      ) : phase === "denied" ? (
        <View className="mt-2 flex-row items-center">
          <Text variant="caption" tone="sos" className="flex-1">
            {strings.report.locationDenied}
          </Text>
          <Text
            variant="caption"
            tone="indigo"
            onPress={onRetry}
            accessibilityRole="button"
          >
            {strings.report.locationRetry}
          </Text>
        </View>
      ) : null}

      {/* Editable address line, mono coordinate cue below. */}
      <View className="mt-5">
        <Text variant="caption" tone="secondary">
          {strings.report.addressLabel}
        </Text>
        <TextInput
          value={location.address ?? ""}
          onChangeText={onAddressChange}
          placeholder={strings.report.addressPlaceholder}
          placeholderTextColor={inkAlpha.muted}
          style={{
            marginTop: 8,
            borderRadius: radius.input,
            borderWidth: 1,
            borderColor: inkAlpha.border,
            backgroundColor: colors.whitewash,
            paddingHorizontal: 14,
            paddingVertical: 12,
            fontFamily: fonts.body,
            fontSize: typeScale.body,
            color: colors.ink,
          }}
        />
        <Text variant="mono" tone="muted" className="mt-2">
          {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
        </Text>
      </View>
    </View>
  );
}
