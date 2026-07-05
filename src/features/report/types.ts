/**
 * Shapes internal to the report flow. The flow assembles a `ReportDraft` step
 * by step, then hands a `NewCaseInput` to `repository.createCase(...)`. Only the
 * repository contract crosses the module boundary; these types stay local to the
 * feature (barrelled through index.ts for the step components, not the app).
 */

import type { Category, GeoLocation, MediaAsset } from "@/data";

/** The ordered steps of the normal report flow. */
export type ReportStep = "media" | "category" | "location" | "details";

/** The steps in order — drives the progress header and the direction-aware
 *  transitions (index delta tells us which way we moved). */
export const REPORT_STEPS: readonly ReportStep[] = [
  "media",
  "category",
  "location",
  "details",
] as const;

/**
 * The in-flight report as the user builds it. Everything is nullable/empty
 * until the relevant step fills it; the flow gates "Next" so a submitted draft
 * is always complete (≥1 photo, a category, a location).
 */
export type ReportDraft = {
  media: MediaAsset[];
  category: Category | null;
  location: GeoLocation | null;
  description: string;
  anonymous: boolean;
};

/** A fresh, empty draft. */
export function emptyDraft(): ReportDraft {
  return {
    media: [],
    category: null,
    location: null,
    description: "",
    anonymous: false,
  };
}
