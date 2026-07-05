/**
 * useVolunteerDashboard — the volunteer dashboard's live data.
 *
 * Two derived lists off one live case stream, plus the current user (for the
 * role gate + the claiming/resolving actor id):
 *  - **nearby**: open (unresolved) cases within radius of "you", nearest first,
 *    with active SOS cases surfaced to the top. Distance is precomputed per row.
 *  - **mine**: cases the current user has claimed, newest first.
 *
 * Data pattern mirrors useMapCases / useCaseDetail (DECISIONS.md): one initial
 * fetch for first paint, then `subscribeCases` (full snapshot on every write,
 * does NOT fire on subscribe) for live updates. Both lists are re-derived from
 * each snapshot, so a claim (reported → acknowledged, claimedBy set) moves a
 * case out of Nearby and into Mine with no manual refetch — the "reflect it
 * live" requirement. The current user is tracked live via `subscribeCurrentUser`
 * so flipping the volunteer role re-renders the gate immediately.
 *
 * "You" is `MOCK_USER_LOCATION` (the map's mock device location); the Supabase
 * phase swaps in the real device location behind the same shape.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Case, GeoLocation, User } from "@/data";
import { distanceMeters, useRepository } from "@/data";
import { MOCK_USER_LOCATION, isUrgent } from "@/features/map";

/** Dashboard search radius — a walkable/short-ride neighbourhood window. */
const NEARBY_RADIUS_M = 5000;

/** A nearby case with its precomputed distance from "you" (metres). */
export type NearbyCase = {
  case: Case;
  distanceM: number;
};

export type VolunteerDashboardState = {
  /** The signed-in user — drives the volunteer role gate + the actor id. */
  currentUser: User | null;
  /** Open cases near you, SOS first then nearest first. */
  nearby: NearbyCase[];
  /** Cases you've claimed, newest first. */
  mine: Case[];
  loading: boolean;
  error: boolean;
  retry: () => void;
};

/** Order: active SOS first, then by ascending distance. */
function byUrgencyThenDistance(a: NearbyCase, b: NearbyCase): number {
  const aUrgent = isUrgent(a.case);
  const bUrgent = isUrgent(b.case);
  if (aUrgent !== bUrgent) return aUrgent ? -1 : 1;
  return a.distanceM - b.distanceM;
}

/** Newest first, by report time. */
function byNewest(a: Case, b: Case): number {
  return b.createdAt.localeCompare(a.createdAt);
}

export function useVolunteerDashboard(): VolunteerDashboardState {
  const repo = useRepository();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [loadToken, setLoadToken] = useState(0);

  const alive = useRef(true);
  const retry = useCallback(() => setLoadToken((t) => t + 1), []);

  // Initial load (and retry): the current user + the full case list.
  useEffect(() => {
    alive.current = true;
    setLoading(true);
    setError(false);
    Promise.all([repo.getCurrentUser(), repo.listCases()])
      .then(([me, all]) => {
        if (!alive.current) return;
        setCurrentUser(me);
        setCases(all);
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

  // Live case stream — re-derive both lists off the snapshot on every write.
  useEffect(() => {
    const unsub = repo.subscribeCases((snapshot) => {
      setCases(snapshot);
      setError(false);
      setLoading(false);
    });
    return unsub;
  }, [repo]);

  // Live current-user stream — the role toggle re-renders the gate at once.
  useEffect(() => {
    const unsub = repo.subscribeCurrentUser((u) => setCurrentUser(u));
    return unsub;
  }, [repo]);

  const you: GeoLocation = MOCK_USER_LOCATION;
  const myId = currentUser?.id ?? null;

  const nearby = useMemo<NearbyCase[]>(() => {
    return cases
      .filter((c) => c.status !== "resolved")
      .map((c) => ({
        case: c,
        distanceM: Math.round(distanceMeters(you, c.location)),
      }))
      .filter((n) => n.distanceM <= NEARBY_RADIUS_M)
      .sort(byUrgencyThenDistance);
  }, [cases, you]);

  const mine = useMemo<Case[]>(() => {
    if (!myId) return [];
    return cases.filter((c) => c.claimedBy === myId).slice().sort(byNewest);
  }, [cases, myId]);

  return { currentUser, nearby, mine, loading, error, retry };
}
