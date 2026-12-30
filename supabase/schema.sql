-- Content Crafter — Supabase schema (drafts sync)
-- Run this once in Supabase Dashboard → SQL Editor → New query → Run.
-- Safe to re-run: tables/indexes are IF NOT EXISTS, policy is dropped+recreated.

create table if not exists public.drafts (
  id text not null,                  -- client-generated UUID (exists in localStorage drafts too)
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled',
  content text not null default '',
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'posted')),
  scheduled_at timestamptz,
  posted_at timestamptz,
  reminded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- If upgrading an existing table created before the composite PK:
-- alter table public.drafts drop constraint if exists drafts_pkey;
-- alter table public.drafts add primary key (user_id, id);

create index if not exists drafts_user_updated_idx
  on public.drafts (user_id, updated_at desc);

alter table public.drafts enable row level security;

drop policy if exists "own drafts" on public.drafts;
create policy "own drafts"
  on public.drafts
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on public.drafts to authenticated;
-- No grants to anon: signed-out users never touch this table (app stays local-only for them).
