/**
 * Geo helpers shared by the repository (radius filters, dedup, "nearby").
 * Pure functions, no dependencies — the Supabase impl can use PostGIS instead
 * but the mock computes distances here.
 */

import type { GeoLocation } from "./types";

const EARTH_RADIUS_M = 6_371_000;

const toRad = (deg: number): number => (deg * Math.PI) / 180;

/**
 * Great-circle distance in metres between two points (haversine). Accurate
 * enough for neighbourhood-scale radii (hundreds of metres to a few km).
 */
export function distanceMeters(a: GeoLocation, b: GeoLocation): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** True when `point` is within `radiusMeters` of `centre`. */
export function isWithin(
  centre: GeoLocation,
  point: GeoLocation,
  radiusMeters: number,
): boolean {
  return distanceMeters(centre, point) <= radiusMeters;
}
