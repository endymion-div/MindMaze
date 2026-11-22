-- MindMaze Optional Supabase Schema (with Row Level Security)
-- Apply in your Supabase SQL Editor if enabling cloud persistence.

create table if not exists public.mindmaze_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null default 'Traveler',
  avatar_id text not null default 'observer',
  xp integer not null default 0,
  best_score integer not null default 0,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  skills jsonb not null default '{"logic":50,"pattern":50,"memory":50,"observation":50,"spatial":50,"math":50,"lateral":50,"crypto":50}'::jsonb,
  solved_room_ids text[] not null default '{}',
  unlocked_achievements text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists public.mindmaze_leaderboard (
  username text primary key,
  avatar_id text not null default 'observer',
  xp integer not null default 0,
  best_score integer not null default 0,
  puzzles_solved integer not null default 0,
  daily_score integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.mindmaze_attempts (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete cascade,
  puzzle_id text not null,
  category text not null,
  difficulty text not null,
  solved boolean not null,
  score integer not null default 0,
  time_seconds integer not null default 0,
  hints_used integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.mindmaze_profiles enable row level security;
alter table public.mindmaze_leaderboard enable row level security;
alter table public.mindmaze_attempts enable row level security;

create policy "Users can view own profile"
  on public.mindmaze_profiles for select
  using (auth.uid() = id);

create policy "Users can upsert own profile"
  on public.mindmaze_profiles for all
  using (auth.uid() = id);

create policy "Leaderboard is publicly readable"
  on public.mindmaze_leaderboard for select
  using (true);

create policy "Authenticated users can update leaderboard"
  on public.mindmaze_leaderboard for insert
  with check (auth.role() = 'authenticated' or auth.role() = 'anon');

create policy "Users can view own attempts"
  on public.mindmaze_attempts for select
  using (auth.uid() = user_id);

create policy "Users can insert own attempts"
  on public.mindmaze_attempts for insert
  with check (auth.uid() = user_id);
