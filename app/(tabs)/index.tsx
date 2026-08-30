/**
 * Home / Map — Mohalla's living heart.
 *
 * A full-bleed live map of the neighbourhood. Branded pins carry all the
 * colour: they breathe while a case is open (the "alive" pulse) and go quiet
 * once resolved. A freshly reported case drops onto the map with a single soft
 * ripple — the signature interaction (built in src/features/map/CasePin).
 *
 * The screen owns: compact header + live count, category/status filters
 * (AND-combined, live off subscribeCases), a tapped-pin callout card, the SOS
 * and Report floating actions, and the branded loading / error / empty states.
 *
 * Note: react-native-maps needs native code, so this renders as a map only in a
 * dev/native build — not Expo Go. Everything else on the screen is pure RN.
 */

import { useMemo, useState } from "react";
import { Platform, View } from "react-native";
import MapView, {
  Marker,
  PROVIDER_DEFAULT,
  PROVIDER_GOOGLE,
} from "react-native-maps";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { OfflineNotice, SleepingDogArt, Text } from "@/ui";
import { colors } from "@/ui/tokens";
import { dockClearance } from "@/ui/tabDock";
import { strings } from "@/lib/strings";
import { useOnline } from "@/lib/connectivity";
import type { Case } from "@/data";
import {
  CaseCallout,
  CasePin,
  FilterBar,
  FloatingActions,
  matchesFilters,
  NEIGHBORHOOD_REGION,
  NO_FILTERS,
  quietMapStyle,
  useMapCases,
  type MapFilters,
} from "@/features/map";

/** iOS uses the default (Apple) provider; Android uses Google. */
const PROVIDER = Platform.OS === "android" ? PROVIDER_GOOGLE : PROVIDER_DEFAULT;

export default function MapScreen(): React.JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const online = useOnline();
  const { cases, loading, error, droppedIds, retry } = useMapCases();

  const [filters, setFilters] = useState<MapFilters>(NO_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visible = useMemo(
    () => cases.filter((c) => matchesFilters(c, filters)),
    [cases, filters],
  );

  const openCount = useMemo(
    () => visible.filter((c) => c.status !== "resolved").length,
    [visible],
  );

  const selected = useMemo<Case | null>(
    () => visible.find((c) => c.id === selectedId) ?? null,
    [visible, selectedId],
  );

  // Float clear of the dock: dock clearance plus a breathing gap above the pill.
  const bottomOffset = dockClearance(insets.bottom) + 16;

  return (
    <View className="flex-1 bg-whitewash">
      {/* The map fills the frame. */}
      <MapView
        provider={PROVIDER}
        style={{ flex: 1 }}
        initialRegion={NEIGHBORHOOD_REGION}
        customMapStyle={quietMapStyle}
        showsPointsOfInterest={false}
        showsCompass={false}
        toolbarEnabled={false}
        onPress={() => setSelectedId(null)}
      >
        {visible.map((c) => (
          <Marker
            key={c.id}
            coordinate={{ latitude: c.location.lat, longitude: c.location.lng }}
            anchor={{ x: 0.5, y: 1 }}
            // Continuous pulse needs the native marker to keep re-rasterising on
            // Android; iOS composites the view directly. Accepted per-pin cost
            // for the signature "alive" feel (documented in DECISIONS.md).
            tracksViewChanges={Platform.OS === "android"}
            accessibilityLabel={strings.map.pinLabel(
              strings.category[c.category].label,
              strings.status[c.sos && c.status !== "resolved" ? "sos" : c.status],
            )}
            onPress={(e) => {
              // Stop the map's onPress from immediately clearing the selection.
              e.stopPropagation();
              setSelectedId(c.id);
            }}
          >
            <CasePin case={c} justDropped={droppedIds.has(c.id)} />
          </Marker>
        ))}
      </MapView>

      {/* ── Top overlay: heading + live count + filters ─────────────────── */}
      <SafeAreaView
        className="bg-whitewash py-4"
        edges={["top"]}
        pointerEvents="box-none"
        style={{ position: "absolute", left: 0, right: 0, top: 0 }}
      >
        <View className="px-5 pt-2 pb-3">
          <Text variant="display">{strings.map.heading}</Text>
          <Text variant="mono" tone="secondary" className="mt-1">
            {openCount > 0
              ? strings.map.liveCount(openCount)
              : strings.map.liveCountAllClear}
          </Text>
        </View>
        <FilterBar filters={filters} onChange={setFilters} />
        {/* Offline notice — quiet, above the live pins (stale data stays usable). */}
        {!online ? <OfflineNotice className="mx-5 mt-3" /> : null}
      </SafeAreaView>

      {/* ── System states over the map ──────────────────────────────────── */}
      {loading ? (
        <StateOverlay bottomOffset={bottomOffset}>
          <Text variant="body" tone="secondary">
            {strings.map.loading}
          </Text>
        </StateOverlay>
      ) : error ? (
        <StateOverlay bottomOffset={bottomOffset}>
          <Text variant="section">{strings.map.errorTitle}</Text>
          <Text variant="secondary" tone="secondary" className="mt-1 text-center">
            {strings.map.errorBody}
          </Text>
          <RetryLink onPress={retry} />
        </StateOverlay>
      ) : visible.length === 0 ? (
        <StateOverlay bottomOffset={bottomOffset}>
          <SleepingDogArt size={80} />
          <Text variant="body" tone="secondary" className="mt-3 text-center">
            {strings.map.empty}
          </Text>
        </StateOverlay>
      ) : null}

      {/* ── Tapped-pin callout ──────────────────────────────────────────── */}
      {selected ? (
        <CaseCallout
          case={selected}
          onViewCase={(id) => router.push(`/case/${id}`)}
          onDismiss={() => setSelectedId(null)}
          bottomOffset={bottomOffset + 72}
        />
      ) : null}

      {/* ── Floating actions ────────────────────────────────────────────── */}
      <FloatingActions
        onReport={() => router.push("/report")}
        onSos={() => router.push("/sos")}
        bottomOffset={bottomOffset}
      />
    </View>
  );
}

/** A calm centred card for loading / error / empty, floating over the map,
 *  clear of the actions. */
function StateOverlay({
  children,
  bottomOffset,
}: {
  children: React.ReactNode;
  bottomOffset: number;
}): React.JSX.Element {
  return (
    <View
      style={{ position: "absolute", left: 24, right: 24, bottom: bottomOffset + 88 }}
      pointerEvents="box-none"
    >
      <View
        className="items-center rounded-card px-5 py-4"
        style={{
          backgroundColor: colors.whitewash,
          borderWidth: 1,
          borderColor: "rgba(31,36,55,0.08)",
        }}
      >
        {children}
      </View>
    </View>
  );
}

function RetryLink({ onPress }: { onPress: () => void }): React.JSX.Element {
  return (
    <Text
      variant="caption"
      tone="indigo"
      onPress={onPress}
      accessibilityRole="button"
      className="mt-3"
    >
      {strings.map.errorRetry}
    </Text>
  );
}
