/**
 * useCaseDetail — loads one case by id and keeps it live.
 *
 * Mirrors the map's data pattern (useMapCases): one `getCase(id)` for the first
 * paint, then `subscribeCases` for live status changes. `subscribeCases`
 * delivers the full snapshot on every write (DECISIONS.md) but does NOT fire on
 * subscribe, so the initial fetch is still needed. We pluck our case out of each
 * snapshot so the status timeline re-sweeps when this case advances.
 *
 * Reporter and volunteer names are resolved off the case via `getUser` and the
 * current user via `getCurrentUser` (to decide whether the thank action shows).
 * Names are looked up whenever the relevant id changes.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { Case, User } from "@/data";
import { useRepository } from "@/data";

export type CaseDetailState = {
  case: Case | null;
  /** The volunteer who claimed the case (name card), or null. */
  volunteer: User | null;
  /** The named reporter, or null when anonymous / not yet loaded. */
  reporter: User | null;
  /** The signed-in user — drives whether the thank action can appear. */
  currentUser: User | null;
  loading: boolean;
  /** Distinct from `notFound`: a real fetch failure (retryable). */
  error: boolean;
  /** The id resolved to no case (deleted / bad link). */
  notFound: boolean;
  retry: () => void;
  /** Optimistically replace the local case (e.g. after thanking). */
  applyLocal: (next: Case) => void;
};

export function useCaseDetail(id: string | undefined): CaseDetailState {
  const repo = useRepository();
  const [c, setCase] = useState<Case | null>(null);
  const [volunteer, setVolunteer] = useState<User | null>(null);
  const [reporter, setReporter] = useState<User | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [loadToken, setLoadToken] = useState(0);

  const alive = useRef(true);

  const retry = useCallback(() => setLoadToken((t) => t + 1), []);
  const applyLocal = useCallback((next: Case) => setCase(next), []);

  // Initial load (and retry).
  useEffect(() => {
    alive.current = true;
    setLoading(true);
    setError(false);
    setNotFound(false);

    if (!id) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    Promise.all([repo.getCase(id), repo.getCurrentUser()])
      .then(([found, me]) => {
        if (!alive.current) return;
        setCurrentUser(me);
        if (!found) {
          setNotFound(true);
          setCase(null);
        } else {
          setCase(found);
        }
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
  }, [repo, id, loadToken]);

  // Live subscription — re-pluck our case from each full snapshot so status
  // changes reflect immediately (and the timeline re-sweeps).
  useEffect(() => {
    if (!id) return;
    const unsub = repo.subscribeCases((snapshot) => {
      const next = snapshot.find((x) => x.id === id) ?? null;
      if (next) setCase(next);
    });
    return unsub;
  }, [repo, id]);

  // Resolve the claimed-by volunteer whenever that id changes.
  const claimedBy = c?.claimedBy ?? null;
  useEffect(() => {
    if (!claimedBy) {
      setVolunteer(null);
      return;
    }
    let live = true;
    repo
      .getUser(claimedBy)
      .then((u) => {
        if (live) setVolunteer(u);
      })
      .catch(() => {
        if (live) setVolunteer(null);
      });
    return () => {
      live = false;
    };
  }, [repo, claimedBy]);

  // Resolve the named reporter whenever that id changes (null when anonymous).
  const reporterId = c && !c.anonymous ? c.reporterId : null;
  useEffect(() => {
    if (!reporterId) {
      setReporter(null);
      return;
    }
    let live = true;
    repo
      .getUser(reporterId)
      .then((u) => {
        if (live) setReporter(u);
      })
      .catch(() => {
        if (live) setReporter(null);
      });
    return () => {
      live = false;
    };
  }, [repo, reporterId]);

  return {
    case: c,
    volunteer,
    reporter,
    currentUser,
    loading,
    error,
    notFound,
    retry,
    applyLocal,
  };
}
