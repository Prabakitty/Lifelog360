create extension if not exists "uuid-ossp";

create table if not exists public.habits (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  color text,
  icon text,
  category text,
  frequency_type text not null check (frequency_type in ('everyday', 'specific_weekdays', 'specific_month_days', 'some_days_per_period')),
  frequency_data jsonb not null default '{}'::jsonb,
  reminder_time time,
  show_streaks boolean not null default true,
  created_at timestamp not null default now()
);

alter table public.habits add column if not exists category text;
alter table public.habits add column if not exists frequency_data jsonb not null default '{}'::jsonb;
alter table public.habits add column if not exists show_streaks boolean not null default true;

alter table public.habits
  drop constraint if exists habits_frequency_type_check;

alter table public.habits
  add constraint habits_frequency_type_check
  check (frequency_type in ('everyday', 'specific_weekdays', 'specific_month_days', 'some_days_per_period'));

create table if not exists public.habit_logs (
  id uuid primary key default uuid_generate_v4(),
  habit_id uuid not null references public.habits(id) on delete cascade,
  completed_date date not null,
  note text,
  created_at timestamp not null default now(),
  unique (habit_id, completed_date)
);

alter table public.habit_logs add column if not exists completed_date date;
alter table public.habit_logs add column if not exists note text;

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'habit_logs'
      and column_name = 'date'
  ) then
    execute 'update public.habit_logs set completed_date = "date" where completed_date is null';
  end if;

  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'habit_logs'
      and column_name = 'notes'
  ) then
    execute 'update public.habit_logs set note = notes where note is null and notes is not null';
  end if;
end
$$;

alter table public.habit_logs
  alter column completed_date set not null;

create unique index if not exists idx_habit_logs_unique_day
  on public.habit_logs (habit_id, completed_date);

create table if not exists public.habit_achievements (
  id uuid primary key default uuid_generate_v4(),
  habit_id uuid not null references public.habits(id) on delete cascade,
  type text not null check (type in ('7_day', '30_day', '100_complete')),
  achieved_at timestamp not null default now(),
  unique (habit_id, type)
);

create index if not exists idx_habits_user_id on public.habits(user_id);
create index if not exists idx_habit_logs_habit_date on public.habit_logs(habit_id, completed_date desc);
create index if not exists idx_habit_achievements_habit on public.habit_achievements(habit_id);

alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;
alter table public.habit_achievements enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'habits' and policyname = 'habits_select_own'
  ) then
    create policy habits_select_own on public.habits
    for select using (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'habits' and policyname = 'habits_insert_own'
  ) then
    create policy habits_insert_own on public.habits
    for insert with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'habits' and policyname = 'habits_update_own'
  ) then
    create policy habits_update_own on public.habits
    for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'habits' and policyname = 'habits_delete_own'
  ) then
    create policy habits_delete_own on public.habits
    for delete using (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'habit_logs' and policyname = 'habit_logs_select_own'
  ) then
    create policy habit_logs_select_own on public.habit_logs
    for select using (
      exists (
        select 1
        from public.habits h
        where h.id = habit_logs.habit_id
          and h.user_id = auth.uid()
      )
    );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'habit_logs' and policyname = 'habit_logs_insert_own'
  ) then
    create policy habit_logs_insert_own on public.habit_logs
    for insert with check (
      exists (
        select 1
        from public.habits h
        where h.id = habit_logs.habit_id
          and h.user_id = auth.uid()
      )
    );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'habit_logs' and policyname = 'habit_logs_update_own'
  ) then
    create policy habit_logs_update_own on public.habit_logs
    for update using (
      exists (
        select 1
        from public.habits h
        where h.id = habit_logs.habit_id
          and h.user_id = auth.uid()
      )
    ) with check (
      exists (
        select 1
        from public.habits h
        where h.id = habit_logs.habit_id
          and h.user_id = auth.uid()
      )
    );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'habit_logs' and policyname = 'habit_logs_delete_own'
  ) then
    create policy habit_logs_delete_own on public.habit_logs
    for delete using (
      exists (
        select 1
        from public.habits h
        where h.id = habit_logs.habit_id
          and h.user_id = auth.uid()
      )
    );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'habit_achievements' and policyname = 'habit_achievements_select_own'
  ) then
    create policy habit_achievements_select_own on public.habit_achievements
    for select using (
      exists (
        select 1
        from public.habits h
        where h.id = habit_achievements.habit_id
          and h.user_id = auth.uid()
      )
    );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'habit_achievements' and policyname = 'habit_achievements_insert_own'
  ) then
    create policy habit_achievements_insert_own on public.habit_achievements
    for insert with check (
      exists (
        select 1
        from public.habits h
        where h.id = habit_achievements.habit_id
          and h.user_id = auth.uid()
      )
    );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'habit_achievements' and policyname = 'habit_achievements_delete_own'
  ) then
    create policy habit_achievements_delete_own on public.habit_achievements
    for delete using (
      exists (
        select 1
        from public.habits h
        where h.id = habit_achievements.habit_id
          and h.user_id = auth.uid()
      )
    );
  end if;
end
$$;
