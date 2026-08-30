-- 001_enums_and_profiles
-- Domain enums + the profiles table (1:1 with auth.users), its auto-create
-- trigger, RLS, and the privileged-column guard.
--
-- Mohalla data foundation. Enums mirror src/data/types.ts exactly.

-- ─── Enums ──────────────────────────────────────────────────────────────────

create type public.case_category as enum ('injured', 'abuse', 'stray_hazard', 'dead');
create type public.case_status   as enum ('reported', 'acknowledged', 'resolved');
create type public.media_kind    as enum ('photo', 'video');

-- ─── profiles ───────────────────────────────────────────────────────────────
-- 1:1 with auth.users. Rows are created by a trigger on auth.users insert, never
-- by the client. Impact counters (reports_made / cases_resolved / animals_helped)
-- and volunteer_verified are privileged: only SECURITY DEFINER RPCs (running as
-- the table owner) may change them.

create table public.profiles (
  id                 uuid primary key references auth.users (id) on delete cascade,
  name               text        not null default '',
  phone              text        not null default '',
  is_volunteer       boolean     not null default false,
  volunteer_verified boolean     not null default false,
  reports_made       int         not null default 0,
  cases_resolved     int         not null default 0,
  animals_helped     int         not null default 0,
  created_at         timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- ─── Auto-create profile on signup ──────────────────────────────────────────
-- Fires as the definer (postgres) so it can insert into the RLS-protected table.
-- search_path pinned to '' per Supabase security guidance; all refs schema-qualified.

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.phone, new.raw_user_meta_data ->> 'phone', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ─── Privileged-column guard ────────────────────────────────────────────────
-- Users may UPDATE their own profile row (name, phone, is_volunteer) via the RLS
-- policy below, but must not touch verification or impact counters. Those change
-- only from SECURITY DEFINER RPCs, which run with the table owner's role. This
-- BEFORE UPDATE trigger raises if a non-owner role tries to change a locked
-- column. RPCs run as the definer so current_user is the owner and they pass.

create function public.guard_profile_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  is_privileged boolean := current_user in ('postgres', 'supabase_admin');
begin
  if is_privileged then
    return new;
  end if;

  if new.volunteer_verified is distinct from old.volunteer_verified
     or new.reports_made   is distinct from old.reports_made
     or new.cases_resolved is distinct from old.cases_resolved
     or new.animals_helped is distinct from old.animals_helped
     or new.id             is distinct from old.id
     or new.created_at     is distinct from old.created_at then
    raise exception 'cannot modify protected profile columns'
      using errcode = 'insufficient_privilege';
  end if;

  return new;
end;
$$;

create trigger guard_profiles_privileged
  before update on public.profiles
  for each row
  execute function public.guard_profile_privileged_columns();

-- ─── RLS: profiles ──────────────────────────────────────────────────────────
-- Community-visible names for signed-in users; each user edits only their own
-- row. No client INSERT (trigger owns creation), no DELETE (cascades with auth).

create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
