-- Run this complete SQL query in your Supabase Project -> SQL Editor

create table if not exists public.player_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  gold integer not null default 100,
  inventory jsonb not null default '{}'::jsonb,
  plots jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- Ensure columns exist if an older player_progress table was already created
alter table public.player_progress
  add column if not exists gold integer not null default 100,
  add column if not exists inventory jsonb not null default '{}'::jsonb,
  add column if not exists plots jsonb not null default '[]'::jsonb,
  add column if not exists updated_at timestamptz not null default now();

-- Grant table permissions to authenticated users
grant usage on schema public to anon, authenticated;
grant select, insert, update on table public.player_progress to authenticated;

-- Enable Row Level Security (RLS) and allow authenticated users to read, insert, and update their own row
alter table public.player_progress enable row level security;

drop policy if exists "Players can view own progress or admin can view all" on public.player_progress;
create policy "Players can view own progress or admin can view all"
  on public.player_progress
  for select
  to authenticated
  using (
    auth.uid() = user_id
    or lower(coalesce(auth.jwt() ->> 'email', '')) = 'toonzajr10@gmail.com'
  );

drop policy if exists "Players can insert own progress" on public.player_progress;
create policy "Players can insert own progress"
  on public.player_progress
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Players can update own progress" on public.player_progress;
create policy "Players can update own progress"
  on public.player_progress
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
