/**
 * Onboarding session — the in-memory gate that decides whether a cold start
 * lands on onboarding or straight on the map.
 *
 * Honest for a mock: state lives in memory only (no AsyncStorage, no new
 * dependency — Phase 8 spec). So every cold start of the JS bundle begins
 * un-onboarded and the root layout redirects to `/onboarding`; finishing (or
 * choosing "continue without an account") flips the flag for the rest of the
 * session. A quiet "replay onboarding" affordance on the profile resets it so
 * the flow is easy to demo repeatedly.
 *
 * The provider sits above the router in `app/_layout.tsx`; `useOnboarding`
 * exposes the flag and the two transitions (`complete`, `replay`).
 */

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

export type OnboardingSession = {
  /** True once the user has finished onboarding or chosen to skip it. */
  onboarded: boolean;
  /** Mark onboarding done (finished the flow, or continued anonymously). */
  complete: () => void;
  /** Reset the gate so the flow can be replayed (dev/demo affordance). */
  replay: () => void;
};

const OnboardingContext = createContext<OnboardingSession | null>(null);

export function OnboardingProvider({
  children,
}: {
  children: ReactNode;
}): React.JSX.Element {
  // Cold start is always un-onboarded (in-memory only — see file header).
  const [onboarded, setOnboarded] = useState(false);

  const complete = useCallback(() => setOnboarded(true), []);
  const replay = useCallback(() => setOnboarded(false), []);

  const value = useMemo<OnboardingSession>(
    () => ({ onboarded, complete, replay }),
    [onboarded, complete, replay],
  );

  return (
    <OnboardingContext.Provider value={value}>
      {children}
    </OnboardingContext.Provider>
  );
}

/** Access the onboarding gate. Must be called under an `OnboardingProvider`. */
export function useOnboarding(): OnboardingSession {
  const ctx = useContext(OnboardingContext);
  if (!ctx) {
    throw new Error(
      "useOnboarding must be used within an OnboardingProvider (wire it in app/_layout.tsx).",
    );
  }
  return ctx;
}
