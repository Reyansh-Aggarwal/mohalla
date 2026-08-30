/**
 * Supabase data-layer surface. `app/_layout.tsx` imports from here to decide
 * whether to build a `SupabaseRepository` (env configured) or fall back to the
 * seeded mock. Screens must NOT import from here — they touch only the
 * `Repository` interface via `@/data`, same rule as the mock.
 */

export { SupabaseRepository } from "./SupabaseRepository";
export { isSupabaseConfigured, getSupabaseConfig } from "./client";
