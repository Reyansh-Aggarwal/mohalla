/**
 * useMyReports — the current user's reported cases, kept fresh.
 *
 * `listMyReports(currentUser.id)` for the first paint, then `subscribeCases`
 * for live status changes (a volunteer acknowledging/resolving one of your
 * reports updates the chip here without a manual refresh). We re-filter the
 * full snapshot to this user's reports so the list stays in sync off the same
 * stream the map uses.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { Case } from "@/data";
import { useRepository } from "@/data";

export type MyReportsState = {
  cases: Case[];
  loading: boolean;
  error: boolean;
  retry: () => void;
};

export function useMyReports(): MyReportsState {
  const repo = useRepository();
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [loadToken, setLoadToken] = useState(0);

  const userId = useRef<string | null>(null);
  const alive = useRef(true);

  const retry = useCallback(() => setLoadToken((t) => t + 1), []);

  // Initial load: resolve the current user, then their reports.
  useEffect(() => {
    alive.current = true;
    setLoading(true);
    setError(false);

    repo
      .getCurrentUser()
      .then((me) => {
        userId.current = me.id;
        return repo.listMyReports(me.id);
      })
      .then((mine) => {
        if (!alive.current) return;
        setCases(mine);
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

  // Live: re-filter the full snapshot to this user's reports, newest first.
  useEffect(() => {
    const unsub = repo.subscribeCases((snapshot) => {
      const uid = userId.current;
      if (!uid) return;
      const mine = snapshot
        .filter((x) => x.reporterId === uid)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      setCases(mine);
      setError(false);
      setLoading(false);
    });
    return unsub;
  }, [repo]);

  return { cases, loading, error, retry };
}
