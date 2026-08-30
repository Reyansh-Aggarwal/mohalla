/**
 * Supabase client factory for Mohalla (React Native / Expo).
 *
 * Config comes from Expo public env vars (`EXPO_PUBLIC_SUPABASE_URL` /
 * `EXPO_PUBLIC_SUPABASE_ANON_KEY`), inlined at build time. When they're absent
 * — the common case while the project is mid-restore — `isSupabaseConfigured()`
 * returns false and `app/_layout.tsx` falls back to the seeded MockRepository,
 * so the app always runs.
 *
 * The client is typed with the generated-style `Database` so every table read,
 * RPC call, and row shape is checked at compile time (no `any` across the data
 * boundary). RN options: sessions persist in AsyncStorage, tokens auto-refresh,
 * and URL-based session detection is off (no web redirect flow — we use
 * anonymous sign-in).
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "./database.types";

/** A `Database`-typed Supabase client — the concrete type the repo depends on. */
export type MohallaSupabaseClient = SupabaseClient<Database>;

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** The resolved config, or null if either env var is missing/blank. */
export type SupabaseConfig = { url: string; anonKey: string };

/**
 * The Supabase config from env, or `null` when unset. A blank string counts as
 * unset (Expo inlines missing vars as `undefined`, but be defensive).
 */
export function getSupabaseConfig(): SupabaseConfig | null {
  const url = SUPABASE_URL?.trim();
  const anonKey = SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) {
    return null;
  }
  return { url, anonKey };
}

/** True when both env vars are present — the app should use Supabase. */
export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

/**
 * Create the RN-tuned, `Database`-typed client. Throws if config is missing —
 * only call this when `isSupabaseConfigured()` is true (the repository does).
 */
export function createSupabaseClient(): MohallaSupabaseClient {
  const config = getSupabaseConfig();
  if (!config) {
    throw new Error(
      "Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL and " +
        "EXPO_PUBLIC_SUPABASE_ANON_KEY, or let the app fall back to the mock.",
    );
  }
  return createClient<Database>(config.url, config.anonKey, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      // No web redirect / magic-link flow — we sign in anonymously.
      detectSessionInUrl: false,
    },
  });
}
