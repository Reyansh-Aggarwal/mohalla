-- 007_anon_access
-- Switch all public reads from `authenticated`-only to `anon, authenticated`
-- so the app can query cases without any sign-in session. Writes that need a
-- known identity (claim / resolve / thank) stay authenticated-only.
-- Also patches create_case to accept an explicit p_reporter_id parameter
-- instead of relying on auth.uid() so anonymous reporters need no session at all.

-- ─── Schema + table SELECT grants for anon ───────────────────────────────────

grant usage on schema public to anon;

grant select on public.cases        to anon;
grant select on public.case_events  to anon;
grant select on public.case_media   to anon;
grant select on public.profiles     to anon;

-- Sequences (mint_case_id) — needed so create_case RPC can call nextval
grant usage, select on public.case_id_seq to anon, authenticated;

-- ─── RLS select policies: open to anon + authenticated ───────────────────────

drop policy "cases_select_authenticated"       on public.cases;
drop policy "case_events_select_authenticated" on public.case_events;
drop policy "case_media_select_authenticated"  on public.case_media;
drop policy "profiles_select_authenticated"    on public.profiles;

create policy "cases_select_public"
  on public.cases for select
  to anon, authenticated
  using (true);

create policy "case_events_select_public"
  on public.case_events for select
  to anon, authenticated
  using (true);

create policy "case_media_select_public"
  on public.case_media for select
  to anon, authenticated
  using (true);

create policy "profiles_select_public"
  on public.profiles for select
  to anon, authenticated
  using (true);

-- ─── Patch create_case to accept an explicit reporter id ─────────────────────
-- Drop the old signature; recreate with p_reporter_id instead of auth.uid().
-- anon callers pass null (anonymous report); authenticated callers can pass
-- their uid or null for anonymous. The authenticity check is removed — any
-- caller (anon or authenticated) may file a report.

drop function public.create_case(
  public.case_category, boolean, double precision, double precision,
  text, text, boolean, jsonb
);

create function public.create_case(
  p_category    public.case_category,
  p_sos         boolean,
  p_lat         double precision,
  p_lng         double precision,
  p_address     text,
  p_description text,
  p_anonymous   boolean,
  p_reporter_id uuid    default null,
  p_media       jsonb   default '[]'::jsonb
)
returns public.cases
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_case  public.cases;
  v_item  jsonb;
begin
  insert into public.cases (category, sos, lat, lng, address, description, anonymous, reporter_id)
  values (
    p_category,
    coalesce(p_sos, false),
    p_lat,
    p_lng,
    p_address,
    coalesce(p_description, ''),
    coalesce(p_anonymous, false),
    case when coalesce(p_anonymous, false) then null else p_reporter_id end
  )
  returning * into v_case;

  -- Media
  if p_media is not null and jsonb_typeof(p_media) = 'array' then
    for v_item in select * from jsonb_array_elements(p_media)
    loop
      insert into public.case_media (case_id, kind, uri, position)
      values (
        v_case.id,
        (v_item ->> 'kind')::public.media_kind,
        v_item ->> 'uri',
        coalesce((v_item ->> 'position')::int, 0)
      );
    end loop;
  end if;

  -- First status event
  insert into public.case_events (case_id, status, actor_id)
  values (v_case.id, 'reported', case when v_case.anonymous then null else p_reporter_id end);

  if not v_case.anonymous and p_reporter_id is not null then
    update public.profiles
      set reports_made = reports_made + 1
      where id = p_reporter_id;
  end if;

  return v_case;
end;
$$;

-- Grant execute to both anon and authenticated
grant execute on function public.create_case(
  public.case_category, boolean, double precision, double precision,
  text, text, boolean, uuid, jsonb
) to anon, authenticated;
