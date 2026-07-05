/**
 * Connectivity — the app's single source of truth for "are we online?".
 *
 * The offline system-state (prompt.md: first-class, in-voice) needs one honest
 * signal every data-backed screen can read. This is that signal, kept in the
 * lib layer (not the Repository) so it stays a device concern, not a data one.
 *
 * In this design-first, mock-layer build there's no live network to observe
 * (no NetInfo dependency, and the mock is in-memory), so the value defaults to
 * online. The provider accepts an `online` override — exactly the shape the
 * native/backend phase drops a real `@react-native-community/netinfo` listener
 * into (mirroring how RepositoryProvider takes an injectable repository). The
 * offline notice is wired on every screen behind this hook, so the state is
 * designed, reachable, and ready — it lights up the moment a real signal exists.
 */

import { createContext, useContext } from "react";
import type { ReactNode } from "react";

const ConnectivityContext = createContext<boolean>(true);

export type ConnectivityProviderProps = {
  children: ReactNode;
  /** Whether the device is online. Defaults true; the native phase feeds a
   *  real NetInfo signal here. */
  online?: boolean;
};

export function ConnectivityProvider({
  children,
  online = true,
}: ConnectivityProviderProps): React.JSX.Element {
  return (
    <ConnectivityContext.Provider value={online}>
      {children}
    </ConnectivityContext.Provider>
  );
}

/** True when the device is online. Read this to gate the shared OfflineNotice. */
export function useOnline(): boolean {
  return useContext(ConnectivityContext);
}
