-- 006_advisor_fixes
-- Post-advisor hardening (security lints after 001–005):
-- - `public_bucket_allows_listing`: the broad SELECT policy let clients LIST
--   every object in the public bucket. Public buckets serve object URLs without
--   any policy, so the read policy is dropped entirely.
-- - `*_security_definer_function_executable`: trigger functions are never
--   called by clients; strip their EXECUTE grants. (`rls_auto_enable` is a
--   pre-existing helper from the project's earlier experiment.)
-- The five case RPCs intentionally keep EXECUTE for `authenticated` — they are
-- the app's only write path for cases.

drop policy "case_media_public_read" on storage.objects;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.guard_profile_privileged_columns() from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
