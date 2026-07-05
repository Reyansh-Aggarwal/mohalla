/**
 * Distance formatting for the volunteer dashboard — mono line, "m" under a km,
 * else one-decimal "km" (matches the map callout's convention). Copy lives in
 * strings.ts so it stays translatable.
 */

import { strings } from "@/lib/strings";

export function formatDistance(meters: number): string {
  if (meters < 1000) return strings.volunteer.distanceMeters(meters);
  return strings.volunteer.distanceKm((meters / 1000).toFixed(1));
}
