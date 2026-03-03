create extension if not exists pgcrypto;

create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  icon text not null default 'fitness',
  color text not null default '#FFD600',
  frequency_type text not null check (frequency_type in ('everyday','specific_days')),
  frequency_days int[] not null default '{}',
  reminder_time time,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits(id) on delete cascade,
  date date not null,
  status text not null check (status in ('completed','skipped','frozen')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(habit_id, date)
);

create table if not exists public.user_gamification (
  user_id uuid primary key references auth.users(id) on delete cascade,
  total_xp int not null default 0,
  current_level int not null default 1,
  current_streak int not null default 0,
  best_streak int not null default 0,
  streak_freeze_inventory int not null default 0,
  updated_at timestamptz not null default now()
);
