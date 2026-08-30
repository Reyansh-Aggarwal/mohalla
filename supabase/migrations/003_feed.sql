-- 003_feed
-- Community feed: posts, likes, comments. Unlike cases, these are direct-write
-- (a signed-in user speaks for themselves), so they carry INSERT/DELETE policies
-- scoped to the author. No UPDATE (posts and comments are immutable once made).

-- ─── posts ──────────────────────────────────────────────────────────────────

create table public.posts (
  id         uuid primary key default gen_random_uuid(),
  author_id  uuid not null references public.profiles (id) on delete cascade,
  text       text not null,
  media_kind public.media_kind,
  media_uri  text,
  created_at timestamptz not null default now()
);

alter table public.posts enable row level security;

create index posts_author_id_idx  on public.posts (author_id);
create index posts_created_at_idx on public.posts (created_at desc);

-- ─── post_likes ─────────────────────────────────────────────────────────────

create table public.post_likes (
  post_id    uuid not null references public.posts (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz default now(),
  primary key (post_id, user_id)
);

alter table public.post_likes enable row level security;

-- (post_id, user_id) PK already indexes post_id-leading lookups; add user_id
-- for the covering-FK advisor and "posts I liked" queries.
create index post_likes_user_id_idx on public.post_likes (user_id);

-- ─── post_comments ──────────────────────────────────────────────────────────

create table public.post_comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts (id) on delete cascade,
  author_id  uuid not null references public.profiles (id) on delete cascade,
  text       text not null,
  created_at timestamptz not null default now()
);

alter table public.post_comments enable row level security;

create index post_comments_post_id_idx   on public.post_comments (post_id);
create index post_comments_author_id_idx on public.post_comments (author_id);

-- ─── RLS: read community-wide, write only for yourself ──────────────────────

create policy "posts_select_authenticated"
  on public.posts for select
  to authenticated
  using (true);

create policy "posts_insert_own"
  on public.posts for insert
  to authenticated
  with check ((select auth.uid()) = author_id);

create policy "posts_delete_own"
  on public.posts for delete
  to authenticated
  using ((select auth.uid()) = author_id);

create policy "post_likes_select_authenticated"
  on public.post_likes for select
  to authenticated
  using (true);

create policy "post_likes_insert_own"
  on public.post_likes for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "post_likes_delete_own"
  on public.post_likes for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "post_comments_select_authenticated"
  on public.post_comments for select
  to authenticated
  using (true);

create policy "post_comments_insert_own"
  on public.post_comments for insert
  to authenticated
  with check ((select auth.uid()) = author_id);

create policy "post_comments_delete_own"
  on public.post_comments for delete
  to authenticated
  using ((select auth.uid()) = author_id);
