/**
 * Public surface of the report feature. The `app/report` route composes the
 * steps, the dedup panel, and the confirmation from here; the SOS route reuses
 * the media/location hooks and the category glyph.
 */

export { StepHeader } from "./StepHeader";
export type { StepHeaderProps } from "./StepHeader";

export { StepShell } from "./StepShell";
export type { StepShellProps } from "./StepShell";

export { MediaStep } from "./MediaStep";
export type { MediaStepProps } from "./MediaStep";

export { CategoryStep } from "./CategoryStep";
export type { CategoryStepProps } from "./CategoryStep";

export { LocationStep } from "./LocationStep";
export type { LocationStepProps } from "./LocationStep";

export { DetailsStep } from "./DetailsStep";
export type { DetailsStepProps } from "./DetailsStep";

export { DedupPanel } from "./DedupPanel";
export type { DedupPanelProps } from "./DedupPanel";

export { ReportConfirmation } from "./ReportConfirmation";
export type { ReportConfirmationProps } from "./ReportConfirmation";

export { CenterPin } from "./CenterPin";
export type { CenterPinProps } from "./CenterPin";

export { useMediaCapture } from "./useMediaCapture";
export type { MediaCapture, MediaDenial } from "./useMediaCapture";

export { useLocationFetch } from "./useLocationFetch";
export type { LocationFetch, LocationPhase } from "./useLocationFetch";

export { REPORT_STEPS, emptyDraft } from "./types";
export type { ReportStep, ReportDraft } from "./types";
