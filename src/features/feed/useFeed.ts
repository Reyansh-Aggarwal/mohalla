/**
 * useFeed — the community feed's live data.
 *
 * Data pattern mirrors useVolunteerDashboard / useCaseDetail (DECISIONS.md): one
 * initial fetch for first paint, then `subscribeFeed` (full snapshot on every
 * write, does NOT fire on subscribe) for live updates. Posts are kept newest
 * first. A like/comment/new-post lands on the next snapshot and re-renders the
 * list with no manual refetch — the "optimistic feel" comes for free from the
 * mock firing listeners synchronously on every write.
 *
 * Author names are resolved via `getUser` and **cached** in a ref-backed map so
 * we never call `getUser` per render (the acceptance criterion). Whenever a
 * snapshot introduces an author id we haven't seen, we fetch it once and bump a
 * version counter so the cache read re-renders. `authorName(id)` is a pure
 * lookup callers use while rendering.
 *
 * The current user is tracked live via `subscribeCurrentUser` so the "you liked
 * this" state and the comment author stay correct if the session user changes.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FeedPost, User } from "@/data";
import { useRepository } from "@/data";
import { strings } from "@/lib/strings";

export type FeedState = {
  /** Posts, newest first. */
  posts: FeedPost[];
  /** The signed-in user — drives the "you liked this" state + comment author. */
  currentUser: User | null;
  loading: boolean;
  error: boolean;
  retry: () => void;
  /** Resolved display name for an author id (cached; never fetches per render). */
  authorName: (id: string) => string;
};

/** Newest first, by created time. */
function byNewest(a: FeedPost, b: FeedPost): number {
  return b.createdAt.localeCompare(a.createdAt);
}

/** Every distinct author id across posts + their comments. */
function authorIdsOf(posts: FeedPost[]): string[] {
  const ids = new Set<string>();
  for (const post of posts) {
    ids.add(post.authorId);
    for (const comment of post.comments) ids.add(comment.authorId);
  }
  return [...ids];
}

export function useFeed(): FeedState {
  const repo = useRepository();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [loadToken, setLoadToken] = useState(0);

  // Author-name cache: id → name. A version bump re-renders when it grows.
  const nameCache = useRef<Map<string, string>>(new Map());
  const [, setNameVersion] = useState(0);
  /** Ids we've already kicked off a fetch for (resolved or in-flight). */
  const requested = useRef<Set<string>>(new Set());

  const alive = useRef(true);
  const retry = useCallback(() => setLoadToken((t) => t + 1), []);

  // Initial load (and retry): the current user + the full feed.
  useEffect(() => {
    alive.current = true;
    setLoading(true);
    setError(false);
    Promise.all([repo.getCurrentUser(), repo.listFeed()])
      .then(([me, feed]) => {
        if (!alive.current) return;
        setCurrentUser(me);
        setPosts(feed.slice().sort(byNewest));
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

  // Live feed stream — re-sort off each snapshot on every write.
  useEffect(() => {
    const unsub = repo.subscribeFeed((snapshot) => {
      setPosts(snapshot.slice().sort(byNewest));
      setError(false);
      setLoading(false);
    });
    return unsub;
  }, [repo]);

  // Live current-user stream.
  useEffect(() => {
    const unsub = repo.subscribeCurrentUser((u) => setCurrentUser(u));
    return unsub;
  }, [repo]);

  // Resolve any author ids we haven't seen — once each, cached in the ref.
  useEffect(() => {
    const missing = authorIdsOf(posts).filter(
      (id) => !requested.current.has(id),
    );
    if (missing.length === 0) return;
    for (const id of missing) requested.current.add(id);

    let live = true;
    void Promise.all(
      missing.map((id) =>
        repo
          .getUser(id)
          .then((u) => {
            if (u) nameCache.current.set(id, u.name);
          })
          .catch(() => {
            /* leave it unresolved → falls back to "A neighbour" */
          }),
      ),
    ).then(() => {
      if (live) setNameVersion((v) => v + 1);
    });
    return () => {
      live = false;
    };
  }, [repo, posts]);

  const authorName = useCallback(
    (id: string): string => nameCache.current.get(id) ?? strings.feed.someone,
    [],
  );

  return useMemo(
    () => ({ posts, currentUser, loading, error, retry, authorName }),
    [posts, currentUser, loading, error, retry, authorName],
  );
}
