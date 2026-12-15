-- AY.LAB Supabase Schema
-- Run this in your Supabase SQL Editor when ready to persist likes, comments, writings & subscribers remotely.

create table if not exists writings (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  type text not null check (type in ('Essay', 'Poem', 'Story', 'Technical', 'Note')),
  excerpt text not null default '',
  content text not null default '',
  read_time text not null default '1 min',
  tags text[] not null default '{}',
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists feed_likes (
  slug text primary key,
  count integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists feed_comments (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  author text not null default 'Anonymous Reader',
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  subscribed_at timestamptz not null default now(),
  is_active boolean not null default true
);

create table if not exists site_content (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists site_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
