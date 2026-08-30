-- 005_storage_and_realtime
-- The 'case-media' storage bucket with per-user folder write isolation, and
-- realtime publication membership for the live-feeling collections.

-- ─── Storage bucket ─────────────────────────────────────────────────────────
-- Public read so media URLs render straight into <Image>. Writes are isolated
-- to a folder named after the uploader's uid: case-media/<uid>/...

insert into storage.buckets (id, name, public)
values ('case-media', 'case-media', true)
on conflict (id) do nothing;

-- Anyone (anon + authenticated) may read objects in this bucket.
create policy "case_media_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'case-media');

-- Signed-in users may upload only into their own uid folder.
create policy "case_media_insert_own_folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'case-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Delete only from your own folder. No UPDATE policy (objects are immutable).
create policy "case_media_delete_own_folder"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'case-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- ─── Realtime ───────────────────────────────────────────────────────────────
-- Add the mutable collections to the realtime publication so the repository's
-- subscribe(...) methods map to live channels. RLS applies to realtime too.

do $$
declare
  v_tables text[] := array[
    'cases', 'case_events', 'posts', 'post_likes', 'post_comments'
  ];
  v_table text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;

  foreach v_table in array v_tables
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = v_table
    ) then
      execute format('alter publication supabase_realtime add table public.%I', v_table);
    end if;
  end loop;
end
$$;
