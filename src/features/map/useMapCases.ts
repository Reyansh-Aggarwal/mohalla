/**
 * Live case data for the map.
 *
 * The Repository's `subscribeCases` delivers the *full* case snapshot on every
 * write (DECISIONS.md) but does NOT fire on subscribe — so we do one initial
 * `listCases()` for the first paint, then subscribe for live updates. Filtering
 * is AND-combined and applied client-side off the snapshot (the map wants the
 * whole neighbourhood in one stream, then narrows it), so changing a filter
 * never refetches.
 *
 * Signature hook-in: we diff each new snapshot's ids against the previous one
 * and expose the ids that just appeared, so the map can fire the pin-drop +
 * ripple on exactly those pins — and only once. This is what the report flow
 * will light up later.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { Case } from "@/data";
import { useRepository } from "@/data";

export type MapCasesState = {
  cases: Case[];
  loading: boolean;
  error: boolean;
  /** Ids that appeared in the most recent snapshot vs the previous one. Empty
   *  on first load (nothing "dropped" — it was always there). */
  droppedIds: ReadonlySet<string>;
  /** Re-run the initial load after an error. */
  retry: () => void;
};

export function useMapCases(): MapCasesState {
  const repo = useRepository();
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [droppedIds, setDroppedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  // Ids we've already seen, so live snapshots only "drop" genuinely new cases.
  const knownIds = useRef<Set<string>>(new Set());
  // Guard state updates after unmount / stale loads.
  const alive = useRef(true);
  const [loadToken, setLoadToken] = useState(0);

  const retry = useCallback(() => {
    setLoadToken((t) => t + 1);
  }, []);

  // Initial load (and retry).
  useEffect(() => {
    alive.current = true;
    setLoading(true);
    setError(false);
    repo
      .listCases()
      .then((initial) => {
        if (!alive.current) return;
        knownIds.current = new Set(initial.map((c) => c.id));
        setCases(initial);
        setDroppedIds(new Set()); // first paint doesn't animate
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

  // Live subscription — fires on every write with the full snapshot.
  useEffect(() => {
    const unsub = repo.subscribeCases((snapshot) => {
      const fresh = snapshot
        .filter((c) => !knownIds.current.has(c.id))
        .map((c) => c.id);
      fresh.forEach((id) => knownIds.current.add(id));
      setDroppedIds(new Set(fresh));
      setCases(snapshot);
      // A live snapshot means data is present; clear any stale error/loading.
      setError(false);
      setLoading(false);
    });
    return unsub;
  }, [repo]);

  return { cases, loading, error, droppedIds, retry };
}
