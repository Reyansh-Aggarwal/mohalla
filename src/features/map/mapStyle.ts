/**
 * Quiet custom map style for the Mohalla live map.
 *
 * The brand rule (CLAUDE.md): the surface stays whitewash-quiet and *the pins
 * carry the colour* — colour means "something happened". So the map itself is
 * whitewashed: warm off-white land, roads a shade darker but never loud, water
 * a soft desaturated indigo, POIs and clutter dimmed right down so a marigold
 * or neem pin reads instantly against it. This is a Google-provider style array
 * (`customMapStyle`); on iOS/Apple the default map already reads clean enough and
 * ignores it.
 *
 * Palette echoes tokens.ts without importing it (this is a data blob, not JS
 * that needs the token module): whitewash #FBF9F4, ink #1F2437, a soft indigo
 * water #DCE2EE.
 */

import type { MapStyleElement } from "react-native-maps";

export const quietMapStyle: MapStyleElement[] = [
  // Base geometry — warm whitewash land.
  { elementType: "geometry", stylers: [{ color: "#FBF9F4" }] },
  // Labels: keep them, but quiet — ink at low weight, whitewash halo.
  {
    elementType: "labels.text.fill",
    stylers: [{ color: "#8A8D99" }],
  },
  {
    elementType: "labels.text.stroke",
    stylers: [{ color: "#FBF9F4" }],
  },
  {
    elementType: "labels.icon",
    stylers: [{ visibility: "off" }],
  },

  // Administrative borders — barely there.
  {
    featureType: "administrative",
    elementType: "geometry",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "administrative.land_parcel",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "administrative.neighborhood",
    elementType: "labels.text.fill",
    stylers: [{ color: "#A9ABB5" }],
  },

  // POI clutter off — a report map, not a places map. Parks stay as a soft
  // neem-tinted wash so green space still reads (neem is the healing colour).
  {
    featureType: "poi",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ visibility: "on" }, { color: "#EEF2E9" }],
  },
  {
    featureType: "poi.park",
    elementType: "labels",
    stylers: [{ visibility: "off" }],
  },

  // Roads — present and legible, but a quiet warm grey, no bright arterials.
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#F0EDE5" }],
  },
  {
    featureType: "road",
    elementType: "labels",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "road.arterial",
    elementType: "geometry",
    stylers: [{ color: "#EAE6DC" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#E4DFD3" }],
  },
  {
    featureType: "road.local",
    elementType: "geometry",
    stylers: [{ color: "#F2EFE8" }],
  },

  // Transit off entirely.
  {
    featureType: "transit",
    stylers: [{ visibility: "off" }],
  },

  // Water — soft desaturated indigo, the old-mohalla door colour, washed pale.
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#DCE2EE" }],
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#9AA6C0" }],
  },
];

/**
 * The seed neighbourhood: Kalyani Nagar / Koregaon Park, Pune. Cases cluster
 * around here (see src/data/mock/seed.ts), so the map opens framed on them.
 * Deltas give ~roughly a 2.5 km window — the whole hotspot in view at once.
 */
export const NEIGHBORHOOD_REGION = {
  latitude: 18.5418,
  longitude: 73.9005,
  latitudeDelta: 0.028,
  longitudeDelta: 0.022,
} as const;

/** Where "you" are for the mock session — the market end, among the pins.
 *  Distances on callouts are measured from here. Supabase phase swaps this for
 *  the device location. */
export const MOCK_USER_LOCATION = {
  lat: 18.5418,
  lng: 73.9005,
} as const;
