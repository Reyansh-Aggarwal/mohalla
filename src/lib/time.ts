/**
 * Time formatting for Mohalla — a warm relative line ("2 hrs ago", "yesterday")
 * and a precise absolute line for the mono, data-feels-like-data treatment
 * (CLAUDE.md: IBM Plex Mono for timestamps).
 *
 * Pure functions, no dependencies. Copy lives in strings.ts; these only decide
 * which phrase applies and format the absolute stamp. `now` is injectable so the
 * output is testable and callers can pin a reference if needed.
 */

import { strings } from "./strings";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * Warm relative phrasing for an ISO timestamp: "just now" under a minute, then
 * minutes, hours, "yesterday", days. Beyond a week we fall back to the absolute
 * date so old cases read precisely rather than "38 days ago".
 */
export function relativeTime(iso: string, now: number = Date.now()): string {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return absoluteDate(iso);
  const diff = Math.max(0, now - then);

  if (diff < MINUTE) return strings.time.justNow;
  if (diff < HOUR) return strings.time.minutesAgo(Math.floor(diff / MINUTE));
  if (diff < DAY) return strings.time.hoursAgo(Math.floor(diff / HOUR));
  const days = Math.floor(diff / DAY);
  if (days <= 7) return strings.time.daysAgo(days);
  return absoluteDate(iso);
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

/**
 * Absolute date+time in a compact, mono-friendly form: "4 Jul 2026 · 08:12".
 * Renders in IBM Plex Mono so timestamps read as data.
 */
export function absoluteDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = d.getDate();
  const month = MONTHS[d.getMonth()] ?? "";
  const year = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${day} ${month} ${year} · ${hh}:${mm}`;
}

/** Date only ("4 Jul 2026") — for the fallback on old relative times. */
export function absoluteDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const month = MONTHS[d.getMonth()] ?? "";
  return `${d.getDate()} ${month} ${d.getFullYear()}`;
}

/** A coordinate pair in the branded mono form: "18.5461, 73.9012". */
export function formatCoords(lat: number, lng: number): string {
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}
