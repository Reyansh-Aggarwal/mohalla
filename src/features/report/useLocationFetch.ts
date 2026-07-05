/**
 * Foreground location fetch for the report + SOS flows.
 *
 * Auto-fetches once on mount. If permission is denied or the fix fails, we fall
 * back to the seeded neighbourhood centre so the flow never dead-ends — the user
 * can still drag the pin to the right spot manually (the brief's requirement).
 * A reverse geocode fills the address line when it's available; it's best-effort
 * and never blocks the coordinate.
 *
 * State machine: idle → fetching → (ready | denied). `denied` still carries a
 * usable fallback coordinate, just flagged so the UI can show the retry + manual
 * hint copy.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import * as Location from "expo-location";

import type { GeoLocation } from "@/data";
import { NEIGHBORHOOD_REGION } from "@/features/map";

export type LocationPhase = "fetching" | "ready" | "denied";

export type LocationFetch = {
  phase: LocationPhase;
  /** The current best coordinate (device fix, fallback, or user-dragged). */
  location: GeoLocation;
  /** Re-run the fetch (after a denial or failure). */
  retry: () => void;
};

/** The seed region centre — where the flow starts the pin when there's no fix. */
const FALLBACK: GeoLocation = {
  lat: NEIGHBORHOOD_REGION.latitude,
  lng: NEIGHBORHOOD_REGION.longitude,
};

/** Best-effort reverse geocode → a short human address. Never throws. */
async function describe(coord: GeoLocation): Promise<string | undefined> {
  try {
    const [place] = await Location.reverseGeocodeAsync({
      latitude: coord.lat,
      longitude: coord.lng,
    });
    if (!place) return undefined;
    // A compact "street, area" line; drop empties so we never render ", ,".
    const parts = [place.name ?? place.street, place.district ?? place.city];
    const line = parts.filter(Boolean).join(", ");
    return line.length > 0 ? line : undefined;
  } catch {
    return undefined;
  }
}

export function useLocationFetch(): LocationFetch {
  const [phase, setPhase] = useState<LocationPhase>("fetching");
  const [location, setLocation] = useState<GeoLocation>(FALLBACK);
  const alive = useRef(true);
  const [token, setToken] = useState(0);

  const retry = useCallback(() => setToken((t) => t + 1), []);

  useEffect(() => {
    alive.current = true;
    setPhase("fetching");

    void (async () => {
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (!perm.granted) {
          if (!alive.current) return;
          setLocation(FALLBACK);
          setPhase("denied");
          return;
        }
        const fix = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (!alive.current) return;
        const coord: GeoLocation = {
          lat: fix.coords.latitude,
          lng: fix.coords.longitude,
        };
        setLocation(coord);
        setPhase("ready");
        // Fill the address after the coordinate is already usable.
        const address = await describe(coord);
        if (alive.current && address) {
          setLocation((prev) => ({ ...prev, address }));
        }
      } catch {
        if (!alive.current) return;
        setLocation(FALLBACK);
        setPhase("denied");
      }
    })();

    return () => {
      alive.current = false;
    };
  }, [token]);

  return { phase, location, retry };
}
