-- My LinkedIn Wand — Supabase schema (drafts sync & AI quota)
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

-- ── Optional: Persistent per-user quota tracking for Free Hosted AI (/api/ai) ──
-- Stores ONLY anonymous daily request counts (no prompts, no post content, no emails).
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default current_date,
  count integer not null default 0 check (count >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

alter table public.ai_usage enable row level security;

drop policy if exists "own ai usage" on public.ai_usage;
create policy "own ai usage"
  on public.ai_usage
  for select
  to authenticated
  using (auth.uid() = user_id);

grant select on public.ai_usage to authenticated;

-- Atomic server-side quota check & increment (called with service_role key by /api/ai).
create or replace function public.consume_ai_quota(
  p_user_id uuid,
  p_daily_limit integer,
  p_global_limit integer
)
returns table (allowed boolean, remaining integer, reason text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'utc')::date;
  v_global integer;
  v_count integer;
begin
  select coalesce(sum(count), 0) into v_global from public.ai_usage where day = v_today;
  if v_global >= p_global_limit then
    return query select false, 0, 'global'::text;
    return;
  end if;

  insert into public.ai_usage (user_id, day, count, updated_at)
  values (p_user_id, v_today, 1, now())
  on conflict (user_id, day) do update
    set count = public.ai_usage.count + 1,
        updated_at = now()
    where public.ai_usage.count < p_daily_limit
  returning public.ai_usage.count into v_count;

  if v_count is null then
    return query select false, 0, 'user'::text;
    return;
  end if;

  return query select true, greatest(0, p_daily_limit - v_count), null::text;
end;
$$;

revoke all on function public.consume_ai_quota(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_ai_quota(uuid, integer, integer) to service_role;

-- ── Cloud preview profile (synced only when signed in with Google) ──
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  headline text not null default '',
  avatar_url text not null default '',
  linkedin_url text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile"
  on public.profiles
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update on public.profiles to authenticated;

-- ── Anonymous product telemetry (signed-in and signed-out funnel events) ──
-- No PII: never stores post text, URLs, emails, IPs, or user-agents.
-- Admin-only read: RLS enabled with NO client select policy (view in Supabase Dashboard or SQL Editor).
create table if not exists public.events (
  id bigserial primary key,
  event text not null,
  props jsonb not null default '{}'::jsonb,
  signed_in boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists events_event_created_idx
  on public.events (event, created_at desc);

alter table public.events enable row level security;
revoke all on table public.events from anon, authenticated;
grant insert on table public.events to service_role;
grant usage, select on sequence public.events_id_seq to service_role;
