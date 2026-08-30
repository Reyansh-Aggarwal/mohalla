-- 002_cases
-- The core case object plus its status-history and media child tables.
-- Human-readable ids ("MOH-0042", mono per branding). RLS: community read,
-- writes only via the SECURITY DEFINER RPCs in 004.

-- ─── Case id sequence + minting ─────────────────────────────────────────────
create sequence public.case_id_seq;

create function public.mint_case_id()
returns text
language sql
volatile
set search_path = ''
as $$
  select 'MOH-' || lpad(nextval('public.case_id_seq')::text, 4, '0');
$$;

-- ─── cases ──────────────────────────────────────────────────────────────────

create table public.cases (
  id                   text primary key default public.mint_case_id(),
  category             public.case_category not null,
  sos                  boolean          not null default false,
  lat                  double precision not null,
  lng                  double precision not null,
  address              text,
  description          text             not null default '',
  anonymous            boolean          not null default false,
  reporter_id          uuid references public.profiles (id) on delete set null,
  claimed_by           uuid references public.profiles (id) on delete set null,
  status               public.case_status not null default 'reported',
  resolution_proof_uri text,
  thanked              boolean          not null default false,
  created_at           timestamptz      not null default now(),

  -- An anonymous report never carries a reporter identity.
  constraint cases_anonymous_no_reporter
    check (not anonymous or reporter_id is null)
);

alter table public.cases enable row level security;

create index cases_status_idx        on public.cases (status);
create index cases_created_at_idx     on public.cases (created_at desc);
create index cases_reporter_id_idx    on public.cases (reporter_id);
create index cases_claimed_by_idx     on public.cases (claimed_by);
create index cases_lat_lng_idx        on public.cases (lat, lng);

-- ─── case_events ────────────────────────────────────────────────────────────
-- Append-only status history. Reconstructs and animates the timeline.

create table public.case_events (
  id         bigint generated always as identity primary key,
  case_id    text        not null references public.cases (id) on delete cascade,
  status     public.case_status not null,
  actor_id   uuid references public.profiles (id) on delete set null,
  note       text,
  created_at timestamptz not null default now()
);

alter table public.case_events enable row level security;

create index case_events_case_id_idx  on public.case_events (case_id);
create index case_events_actor_id_idx on public.case_events (actor_id);

-- ─── case_media ─────────────────────────────────────────────────────────────

create table public.case_media (
  id       bigint generated always as identity primary key,
  case_id  text    not null references public.cases (id) on delete cascade,
  kind     public.media_kind not null,
  uri      text    not null,
  position int     not null default 0
);

alter table public.case_media enable row level security;

create index case_media_case_id_idx on public.case_media (case_id);

-- ─── RLS: read-only for the community; all writes go through RPCs ────────────
-- No INSERT / UPDATE / DELETE policies on these tables: without a permissive
-- write policy, the authenticated role cannot mutate them directly. The
-- SECURITY DEFINER RPCs run as the table owner and bypass RLS.

create policy "cases_select_authenticated"
  on public.cases for select
  to authenticated
  using (true);

create policy "case_events_select_authenticated"
  on public.case_events for select
  to authenticated
  using (true);

create policy "case_media_select_authenticated"
  on public.case_media for select
  to authenticated
  using (true);
