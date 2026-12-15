-- AY.LAB Production Supabase Schema (with Row-Level Security & Media Storage)
-- Paste and run this once in your Supabase SQL Editor.

-- 1. Writings table
create table if not exists writings (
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

alter table writings enable row level security;

drop policy if exists "Public can read published writings" on writings;
create policy "Public can read published writings"
  on writings for select
  using (is_published = true or auth.role() = 'authenticated');

drop policy if exists "Admin can manage writings" on writings;
create policy "Admin can manage writings"
  on writings for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- 2. Feed Likes table + atomic toggle RPC
create table if not exists feed_likes (
  slug text primary key,
  count integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table feed_likes enable row level security;

drop policy if exists "Public can read likes" on feed_likes;
create policy "Public can read likes"
  on feed_likes for select
  using (true);

create or replace function toggle_feed_like(target_slug text, delta integer)
returns integer
language plpgsql
security definer
as $$
declare
  new_count integer;
begin
  insert into feed_likes (slug, count, updated_at)
  values (target_slug, greatest(0, delta), now())
  on conflict (slug) do update
  set count = greatest(0, feed_likes.count + delta),
      updated_at = now()
  returning count into new_count;
  return new_count;
end;
$$;

-- 3. Feed Comments table
create table if not exists feed_comments (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  author text not null default 'Anonymous Reader',
  body text not null,
  created_at timestamptz not null default now()
);

alter table feed_comments enable row level security;

drop policy if exists "Public can read comments" on feed_comments;
create policy "Public can read comments"
  on feed_comments for select
  using (true);

drop policy if exists "Anyone can post comments" on feed_comments;
create policy "Anyone can post comments"
  on feed_comments for insert
  with check (char_length(trim(body)) > 0 and char_length(body) <= 2000);

drop policy if exists "Admin can delete comments" on feed_comments;
create policy "Admin can delete comments"
  on feed_comments for delete
  using (auth.role() = 'authenticated');

-- 4. Newsletter Subscribers table
create table if not exists subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  subscribed_at timestamptz not null default now(),
  is_active boolean not null default true
);

alter table subscribers enable row level security;

drop policy if exists "Anyone can subscribe" on subscribers;
create policy "Anyone can subscribe"
  on subscribers for insert
  with check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');

drop policy if exists "Admin can view subscribers" on subscribers;
create policy "Admin can view subscribers"
  on subscribers for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin can manage subscribers" on subscribers;
create policy "Admin can manage subscribers"
  on subscribers for update
  using (auth.role() = 'authenticated');

-- 5. Editable Site Content (Home, About, Now)
create table if not exists site_content (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table site_content enable row level security;

drop policy if exists "Public can read site content" on site_content;
create policy "Public can read site content"
  on site_content for select
  using (true);

drop policy if exists "Admin can update site content" on site_content;
create policy "Admin can update site content"
  on site_content for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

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
  with check (bucket_id = 'media' and auth.role() = 'authenticated');

drop policy if exists "Admin can delete media" on storage.objects;
create policy "Admin can delete media"
  on storage.objects for delete
  using (bucket_id = 'media' and auth.role() = 'authenticated');
