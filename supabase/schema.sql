-- Run this SQL query in your Supabase Project -> SQL Editor
-- Creates the player_progress table with Row Level Security (RLS) policies.

create table if not exists public.player_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  gold integer not null default 100,
  inventory jsonb not null default '{}'::jsonb,
  plots jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.player_progress enable row level security;

drop policy if exists "Players can view own progress or admin can view all" on public.player_progress;
create policy "Players can view own progress or admin can view all"
  on public.player_progress
  for select
  using (
    auth.uid() = user_id
    or lower(coalesce(auth.jwt() ->> 'email', '')) = 'toonzajr10@gmail.com'
  );

drop policy if exists "Players can insert own progress" on public.player_progress;
create policy "Players can insert own progress"
  on public.player_progress
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Players can update own progress" on public.player_progress;
create policy "Players can update own progress"
  on public.player_progress
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
