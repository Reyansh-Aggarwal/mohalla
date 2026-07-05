/**
 * Public surface of the onboarding feature. The `app/onboarding` route composes
 * the steps from these; the root layout uses the session gate to decide whether
 * to redirect there on cold start.
 */

export { OnboardingProvider, useOnboarding } from "./session";
export type { OnboardingSession } from "./session";

export { ProgressDots } from "./ProgressDots";
export type { ProgressDotsProps } from "./ProgressDots";

export { OtpInput, OTP_LENGTH } from "./OtpInput";
export type { OtpInputProps } from "./OtpInput";

export { VerifiedBeat } from "./VerifiedBeat";
export type { VerifiedBeatProps } from "./VerifiedBeat";
