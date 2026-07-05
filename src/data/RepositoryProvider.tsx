/**
 * Repository provider + hook. Screens get their data surface from here and
 * never import the mock directly (CLAUDE.md convention). Swapping in the
 * Supabase implementation later is a one-line change in `app/_layout.tsx`:
 * pass a different `Repository` to the provider.
 *
 * The repository instance is created once and held stable for the app's life,
 * so its in-memory state and listener registrations persist across renders.
 */

import { createContext, useContext, useMemo } from "react";
import type { ReactNode } from "react";

import type { Repository } from "./repository";
import { MockRepository } from "./mock/MockRepository";

const RepositoryContext = createContext<Repository | null>(null);

export type RepositoryProviderProps = {
  children: ReactNode;
  /** Optional override — inject a Supabase (or test) repository. Defaults to
   *  the seeded MockRepository. */
  repository?: Repository;
};

export function RepositoryProvider({
  children,
  repository,
}: RepositoryProviderProps): React.JSX.Element {
  // Create the mock once; a caller-provided repository is used as-is.
  const value = useMemo<Repository>(
    () => repository ?? new MockRepository(),
    [repository],
  );
  return (
    <RepositoryContext.Provider value={value}>
      {children}
    </RepositoryContext.Provider>
  );
}

/**
 * Access the app's repository. Must be called under a `RepositoryProvider`;
 * throws otherwise so a missing provider fails loud in development.
 */
export function useRepository(): Repository {
  const repo = useContext(RepositoryContext);
  if (!repo) {
    throw new Error(
      "useRepository must be used within a RepositoryProvider (wire it in app/_layout.tsx).",
    );
  }
  return repo;
}
