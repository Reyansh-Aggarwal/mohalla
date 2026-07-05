/**
 * useProfile — the current user, kept live.
 *
 * `getCurrentUser()` for the first paint, then `subscribeCurrentUser` for live
 * changes so impact numbers and the volunteer role reflect actions taken
 * elsewhere (resolving a case bumps impact; the dashboard opt-in flips the
 * role) without a manual refresh. Mirrors the data pattern in
 * useVolunteerDashboard (DECISIONS.md): one fetch, then the subscription.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "@/data";
import { useRepository } from "@/data";

export type ProfileState = {
  user: User | null;
  loading: boolean;
  error: boolean;
  retry: () => void;
};

export function useProfile(): ProfileState {
  const repo = useRepository();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [loadToken, setLoadToken] = useState(0);

  const alive = useRef(true);
  const retry = useCallback(() => setLoadToken((t) => t + 1), []);

  // Initial load (and retry).
  useEffect(() => {
    alive.current = true;
    setLoading(true);
    setError(false);
    repo
      .getCurrentUser()
      .then((me) => {
        if (!alive.current) return;
        setUser(me);
        setLoading(false);
      })
      .catch(() => {
        if (!alive.current) return;
        setError(true);
        setLoading(false);
      });
    return () => {
      alive.current = false;
    };
  }, [repo, loadToken]);

  // Live current-user stream — role + impact updates land without a refetch.
  useEffect(() => {
    const unsub = repo.subscribeCurrentUser((u) => {
      setUser(u);
      setError(false);
      setLoading(false);
    });
    return unsub;
  }, [repo]);

  return { user, loading, error, retry };
}
