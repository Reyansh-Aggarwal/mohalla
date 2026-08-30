-- 004_rpcs
-- The guarded write paths for cases. Every case mutation lives here. All are
-- SECURITY DEFINER (run as the table owner, bypassing RLS) with search_path
-- pinned to '' and EXECUTE granted only to the authenticated role. Each one
-- validates the caller and the case state itself — the DB, not the client, is
-- the source of truth for who may do what.

-- ─── create_case ────────────────────────────────────────────────────────────
-- Files a report. Inserts the case, its media, the first ('reported') event,
-- and bumps the reporter's reports_made when not anonymous. Returns the row.

create function public.create_case(
  p_category    public.case_category,
  p_sos         boolean,
  p_lat         double precision,
  p_lng         double precision,
  p_address     text,
  p_description text,
  p_anonymous   boolean,
  p_media       jsonb default '[]'::jsonb
)
returns public.cases
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := (select auth.uid());
  v_case  public.cases;
  v_item  jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'insufficient_privilege';
  end if;

  insert into public.cases (category, sos, lat, lng, address, description, anonymous, reporter_id)
  values (
    p_category,
    coalesce(p_sos, false),
    p_lat,
    p_lng,
    p_address,
    coalesce(p_description, ''),
    coalesce(p_anonymous, false),
    case when coalesce(p_anonymous, false) then null else v_uid end
  )
  returning * into v_case;

  -- Media from the jsonb array: [{ "kind": "...", "uri": "...", "position": n }]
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

  -- First status event: reported. Actor is the reporter, or null if anonymous.
  insert into public.case_events (case_id, status, actor_id)
  values (v_case.id, 'reported', case when v_case.anonymous then null else v_uid end);

  if not v_case.anonymous then
    update public.profiles
      set reports_made = reports_made + 1
      where id = v_uid;
  end if;

  return v_case;
end;
$$;

-- ─── claim_case ─────────────────────────────────────────────────────────────
-- A verified volunteer claims an open case. Row-locked to prevent double-claim
-- races. Only moves reported → acknowledged (an already-acknowledged case keeps
-- its status but records the claimer).

create function public.claim_case(p_case_id text)
returns public.cases
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := (select auth.uid());
  v_case public.cases;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'insufficient_privilege';
  end if;

  if not exists (
    select 1 from public.profiles where id = v_uid and is_volunteer = true
  ) then
    raise exception 'not_volunteer' using errcode = 'insufficient_privilege';
  end if;

  select * into v_case from public.cases where id = p_case_id for update;

  if not found then
    raise exception 'not_found' using errcode = 'no_data_found';
  end if;

  if v_case.status = 'resolved' then
    raise exception 'already_resolved' using errcode = 'invalid_parameter_value';
  end if;

  if v_case.claimed_by is not null then
    raise exception 'already_claimed' using errcode = 'unique_violation';
  end if;

  update public.cases
    set claimed_by = v_uid,
        status     = case when status = 'reported' then 'acknowledged' else status end
    where id = p_case_id
    returning * into v_case;

  insert into public.case_events (case_id, status, actor_id)
  values (v_case.id, 'acknowledged', v_uid);

  return v_case;
end;
$$;

-- ─── update_case_status ─────────────────────────────────────────────────────
-- Move a case to a non-terminal status with an optional note (e.g. re-affirm
-- acknowledged, add an "on my way" note). Caller must be the claimer or the
-- reporter. Cannot resolve here — that goes through resolve_case.

create function public.update_case_status(
  p_case_id text,
  p_status  public.case_status,
  p_note    text default null
)
returns public.cases
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := (select auth.uid());
  v_case public.cases;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'insufficient_privilege';
  end if;

  if p_status = 'resolved' then
    raise exception 'use_resolve_case' using errcode = 'invalid_parameter_value';
  end if;

  select * into v_case from public.cases where id = p_case_id for update;

  if not found then
    raise exception 'not_found' using errcode = 'no_data_found';
  end if;

  if v_uid is distinct from v_case.claimed_by
     and v_uid is distinct from v_case.reporter_id then
    raise exception 'not_authorized' using errcode = 'insufficient_privilege';
  end if;

  update public.cases
    set status = p_status
    where id = p_case_id
    returning * into v_case;

  insert into public.case_events (case_id, status, actor_id, note)
  values (v_case.id, p_status, v_uid, p_note);

  return v_case;
end;
$$;

-- ─── resolve_case ───────────────────────────────────────────────────────────
-- The claimer closes the case with proof. Bumps their impact counters. Row-
-- locked and idempotent-guarded so a double-tap can't double-count.

create function public.resolve_case(
  p_case_id   text,
  p_proof_uri text default null,
  p_note      text default null
)
returns public.cases
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := (select auth.uid());
  v_case public.cases;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'insufficient_privilege';
  end if;

  select * into v_case from public.cases where id = p_case_id for update;

  if not found then
    raise exception 'not_found' using errcode = 'no_data_found';
  end if;

  if v_uid is distinct from v_case.claimed_by then
    raise exception 'not_claimer' using errcode = 'insufficient_privilege';
  end if;

  if v_case.status = 'resolved' then
    -- Already resolved: return as-is without double-counting impact.
    return v_case;
  end if;

  update public.cases
    set status               = 'resolved',
        resolution_proof_uri = p_proof_uri
    where id = p_case_id
    returning * into v_case;

  insert into public.case_events (case_id, status, actor_id, note)
  values (v_case.id, 'resolved', v_uid, p_note);

  update public.profiles
    set cases_resolved = cases_resolved + 1,
        animals_helped = animals_helped + 1
    where id = v_uid;

  return v_case;
end;
$$;

-- ─── thank_volunteer ────────────────────────────────────────────────────────
-- The reporter closes the kudos loop on a resolved case. Idempotent.

create function public.thank_volunteer(p_case_id text)
returns public.cases
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := (select auth.uid());
  v_case public.cases;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'insufficient_privilege';
  end if;

  select * into v_case from public.cases where id = p_case_id for update;

  if not found then
    raise exception 'not_found' using errcode = 'no_data_found';
  end if;

  if v_uid is distinct from v_case.reporter_id then
    raise exception 'not_reporter' using errcode = 'insufficient_privilege';
  end if;

  if v_case.status <> 'resolved' then
    raise exception 'not_resolved' using errcode = 'invalid_parameter_value';
  end if;

  update public.cases
    set thanked = true
    where id = p_case_id
    returning * into v_case;

  return v_case;
end;
$$;

-- ─── Grants ─────────────────────────────────────────────────────────────────
-- Guarded paths are for signed-in users only. Strip the default public/anon
-- EXECUTE and grant to authenticated explicitly.

revoke execute on function public.create_case(public.case_category, boolean, double precision, double precision, text, text, boolean, jsonb) from public, anon;
revoke execute on function public.claim_case(text)                                from public, anon;
revoke execute on function public.update_case_status(text, public.case_status, text) from public, anon;
revoke execute on function public.resolve_case(text, text, text)                  from public, anon;
revoke execute on function public.thank_volunteer(text)                           from public, anon;

grant execute on function public.create_case(public.case_category, boolean, double precision, double precision, text, text, boolean, jsonb) to authenticated;
grant execute on function public.claim_case(text)                                to authenticated;
grant execute on function public.update_case_status(text, public.case_status, text) to authenticated;
grant execute on function public.resolve_case(text, text, text)                  to authenticated;
grant execute on function public.thank_volunteer(text)                           to authenticated;
