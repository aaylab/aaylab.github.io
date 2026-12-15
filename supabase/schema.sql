-- AY.LAB Production Supabase Schema (with Grants, RLS & Media Storage)
-- Paste and run this in your Supabase SQL Editor.

-- 0. Schema usage & default grants
grant usage on schema public to anon, authenticated;

-- 1. Writings table
create table if not exists public.writings (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  type text not null check (type in ('Essay', 'Poem', 'Story', 'Technical', 'Note')),
  excerpt text not null default '',
  content text not null default '',
  read_time text not null default '1 min',
  tags text[] not null default '{}',
  images text[] not null default '{}',
  is_published boolean not null default true,
  published_date text not null default to_char(now(), 'Mon YYYY'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select on public.writings to anon;
grant all on public.writings to authenticated;

alter table public.writings enable row level security;

drop policy if exists "Public can read published writings" on public.writings;
create policy "Public can read published writings"
  on public.writings for select
  using (is_published = true or auth.uid() is not null);

drop policy if exists "Admin can manage writings" on public.writings;
create policy "Admin can manage writings"
  on public.writings for all
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

-- 2. Feed Likes table + atomic toggle RPC
create table if not exists public.feed_likes (
  slug text primary key,
  count integer not null default 0,
  updated_at timestamptz not null default now()
);

grant select on public.feed_likes to anon, authenticated;

alter table public.feed_likes enable row level security;

drop policy if exists "Public can read likes" on public.feed_likes;
create policy "Public can read likes"
  on public.feed_likes for select
  using (true);

create or replace function public.toggle_feed_like(target_slug text, delta integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count integer;
begin
  insert into public.feed_likes (slug, count, updated_at)
  values (target_slug, greatest(0, delta), now())
  on conflict (slug) do update
  set count = greatest(0, public.feed_likes.count + delta),
      updated_at = now()
  returning count into new_count;
  return new_count;
end;
$$;

grant execute on function public.toggle_feed_like(text, integer) to anon, authenticated;

-- 3. Feed Comments table
create table if not exists public.feed_comments (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  author text not null default 'Anonymous Reader',
  body text not null,
  created_at timestamptz not null default now()
);

grant select, insert on public.feed_comments to anon, authenticated;
grant delete on public.feed_comments to authenticated;

alter table public.feed_comments enable row level security;

drop policy if exists "Public can read comments" on public.feed_comments;
create policy "Public can read comments"
  on public.feed_comments for select
  using (true);

drop policy if exists "Anyone can post comments" on public.feed_comments;
create policy "Anyone can post comments"
  on public.feed_comments for insert
  with check (char_length(trim(body)) > 0 and char_length(body) <= 2000);

drop policy if exists "Admin can delete comments" on public.feed_comments;
create policy "Admin can delete comments"
  on public.feed_comments for delete
  using (auth.uid() is not null);

-- 4. Newsletter Subscribers table
create table if not exists public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  subscribed_at timestamptz not null default now(),
  is_active boolean not null default true
);

grant insert on public.subscribers to anon, authenticated;
grant select, update, delete on public.subscribers to authenticated;

alter table public.subscribers enable row level security;

drop policy if exists "Anyone can subscribe" on public.subscribers;
create policy "Anyone can subscribe"
  on public.subscribers for insert
  with check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');

drop policy if exists "Admin can view subscribers" on public.subscribers;
create policy "Admin can view subscribers"
  on public.subscribers for select
  using (auth.uid() is not null);

drop policy if exists "Admin can manage subscribers" on public.subscribers;
create policy "Admin can manage subscribers"
  on public.subscribers for update
  using (auth.uid() is not null);

-- 5. Editable Site Content (Home, About, Now)
create table if not exists public.site_content (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

grant select on public.site_content to anon;
grant all on public.site_content to authenticated;

alter table public.site_content enable row level security;

drop policy if exists "Public can read site content" on public.site_content;
create policy "Public can read site content"
  on public.site_content for select
  using (true);

drop policy if exists "Admin can update site content" on public.site_content;
create policy "Admin can update site content"
  on public.site_content for all
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

-- 6. Public Media Storage Bucket for Poem/Essay Images
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists "Public can view media" on storage.objects;
create policy "Public can view media"
  on storage.objects for select
  using (bucket_id = 'media');

drop policy if exists "Admin can upload media" on storage.objects;
create policy "Admin can upload media"
  on storage.objects for insert
  with check (bucket_id = 'media' and auth.uid() is not null);

drop policy if exists "Admin can delete media" on storage.objects;
create policy "Admin can delete media"
  on storage.objects for delete
  using (bucket_id = 'media' and auth.uid() is not null);

-- 7. Projects table
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text not null default '',
  full_story text not null default '',
  tags text[] not null default '{}',
  cover_image text not null default '',
  live_url text not null default '',
  github_url text not null default '',
  year text not null default '2026',
  status text not null default 'Active' check (status in ('Active', 'Completed', 'Research')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select on public.projects to anon;
grant all on public.projects to authenticated;

alter table public.projects enable row level security;

drop policy if exists "Public can read projects" on public.projects;
create policy "Public can read projects"
  on public.projects for select
  using (true);

drop policy if exists "Admin can manage projects" on public.projects;
create policy "Admin can manage projects"
  on public.projects for all
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

-- 8. Bookshelf table
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null,
  status text not null default 'reading' check (status in ('reading', 'read', 'recommend')),
  note text not null default '',
  cover_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select on public.books to anon;
grant all on public.books to authenticated;

alter table public.books enable row level security;

drop policy if exists "Public can read books" on public.books;
create policy "Public can read books"
  on public.books for select
  using (true);

drop policy if exists "Admin can manage books" on public.books;
create policy "Admin can manage books"
  on public.books for all
  using (auth.uid() is not null)
  with check (auth.uid() is not null);
