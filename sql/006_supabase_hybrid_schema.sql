-- ============================================================================
-- LifeLog360 Supabase Database Schema
-- Run this SQL in your Supabase Dashboard > SQL Editor
-- ============================================================================

-- NOTE:
-- Supabase SQL Editor does NOT allow setting database parameters like app.jwt_secret.
-- So we intentionally do not run ALTER DATABASE here.

-- Optional clean reset (ONLY run this block if you want to delete old data/tables)
-- DROP TABLE IF EXISTS public.habit_achievements CASCADE;
-- DROP TABLE IF EXISTS public.habit_logs CASCADE;
-- DROP TABLE IF EXISTS public.habits CASCADE;
-- DROP TABLE IF EXISTS public.daily_notes CASCADE;
-- DROP TABLE IF EXISTS public.sleep_logs CASCADE;
-- DROP TABLE IF EXISTS public.water_logs CASCADE;
-- DROP TABLE IF EXISTS public.financial_logs CASCADE;
-- DROP TABLE IF EXISTS public.mood_logs CASCADE;
-- DROP TABLE IF EXISTS public.steps_logs CASCADE;

-- ============================================================================
-- HABITS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.habits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    color TEXT DEFAULT '#3B82F6',
    icon TEXT DEFAULT 'ðŸ“Œ',
    category TEXT,
    frequency_type TEXT NOT NULL DEFAULT 'daily',
    frequency_data JSONB NOT NULL DEFAULT '{}',
    reminder_time TEXT,
    show_streaks BOOLEAN NOT NULL DEFAULT true,
    is_archived BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policy for habits
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own habits" ON public.habits;
DROP POLICY IF EXISTS "Users can insert their own habits" ON public.habits;
DROP POLICY IF EXISTS "Users can update their own habits" ON public.habits;
DROP POLICY IF EXISTS "Users can delete their own habits" ON public.habits;

CREATE POLICY "Users can view their own habits"
    ON public.habits FOR SELECT
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can insert their own habits"
    ON public.habits FOR INSERT
    WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY "Users can update their own habits"
    ON public.habits FOR UPDATE
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can delete their own habits"
    ON public.habits FOR DELETE
    USING (auth.uid()::text = user_id::text);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_habits_user_id ON public.habits(user_id);
CREATE INDEX IF NOT EXISTS idx_habits_created_at ON public.habits(created_at DESC);

-- ============================================================================
-- HABIT LOGS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.habit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    habit_id UUID NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
    completed_date DATE NOT NULL,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(habit_id, completed_date)
);

-- RLS Policy for habit_logs
ALTER TABLE public.habit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their habit logs" ON public.habit_logs;
DROP POLICY IF EXISTS "Users can insert their habit logs" ON public.habit_logs;
DROP POLICY IF EXISTS "Users can update their habit logs" ON public.habit_logs;
DROP POLICY IF EXISTS "Users can delete their habit logs" ON public.habit_logs;

CREATE POLICY "Users can view their habit logs"
    ON public.habit_logs FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.habits 
        WHERE habits.id = habit_logs.habit_id 
        AND habits.user_id::text = auth.uid()::text
    ));

CREATE POLICY "Users can insert their habit logs"
    ON public.habit_logs FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.habits 
        WHERE habits.id = habit_logs.habit_id 
        AND habits.user_id::text = auth.uid()::text
    ));

CREATE POLICY "Users can update their habit logs"
    ON public.habit_logs FOR UPDATE
    USING (EXISTS (
        SELECT 1 FROM public.habits 
        WHERE habits.id = habit_logs.habit_id 
        AND habits.user_id::text = auth.uid()::text
    ));

CREATE POLICY "Users can delete their habit logs"
    ON public.habit_logs FOR DELETE
    USING (EXISTS (
        SELECT 1 FROM public.habits 
        WHERE habits.id = habit_logs.habit_id 
        AND habits.user_id::text = auth.uid()::text
    ));

-- Indexes
CREATE INDEX IF NOT EXISTS idx_habit_logs_habit_id ON public.habit_logs(habit_id);
CREATE INDEX IF NOT EXISTS idx_habit_logs_completed_date ON public.habit_logs(completed_date DESC);

-- ============================================================================
-- HABIT ACHIEVEMENTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.habit_achievements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    habit_id UUID NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    achieved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(habit_id, type)
);

-- RLS Policy for habit_achievements
ALTER TABLE public.habit_achievements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their habit achievements" ON public.habit_achievements;
DROP POLICY IF EXISTS "Users can insert their habit achievements" ON public.habit_achievements;

CREATE POLICY "Users can view their habit achievements"
    ON public.habit_achievements FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.habits 
        WHERE habits.id = habit_achievements.habit_id 
        AND habits.user_id::text = auth.uid()::text
    ));

CREATE POLICY "Users can insert their habit achievements"
    ON public.habit_achievements FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.habits 
        WHERE habits.id = habit_achievements.habit_id 
        AND habits.user_id::text = auth.uid()::text
    ));

-- Indexes
CREATE INDEX IF NOT EXISTS idx_habit_achievements_habit_id ON public.habit_achievements(habit_id);

-- ============================================================================
-- DAILY NOTES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.daily_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    timestamp BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    images JSONB DEFAULT '[]',
    mood_emoji TEXT,
    tags JSONB DEFAULT '[]',
    is_premium BOOLEAN DEFAULT false,
    pinned BOOLEAN DEFAULT false,
    is_locked BOOLEAN DEFAULT false
);

-- RLS Policy for daily_notes
ALTER TABLE public.daily_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own daily notes" ON public.daily_notes;
DROP POLICY IF EXISTS "Users can insert their own daily notes" ON public.daily_notes;
DROP POLICY IF EXISTS "Users can update their own daily notes" ON public.daily_notes;
DROP POLICY IF EXISTS "Users can delete their own daily notes" ON public.daily_notes;

CREATE POLICY "Users can view their own daily notes"
    ON public.daily_notes FOR SELECT
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can insert their own daily notes"
    ON public.daily_notes FOR INSERT
    WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY "Users can update their own daily notes"
    ON public.daily_notes FOR UPDATE
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can delete their own daily notes"
    ON public.daily_notes FOR DELETE
    USING (auth.uid()::text = user_id::text);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_daily_notes_user_id ON public.daily_notes(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_notes_timestamp ON public.daily_notes(timestamp DESC);

-- ============================================================================
-- SLEEP LOGS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.sleep_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    hours DECIMAL(4,2) NOT NULL,
    quality TEXT NOT NULL,
    notes TEXT DEFAULT '',
    timestamp BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS Policy for sleep_logs
ALTER TABLE public.sleep_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own sleep logs" ON public.sleep_logs;
DROP POLICY IF EXISTS "Users can insert their own sleep logs" ON public.sleep_logs;
DROP POLICY IF EXISTS "Users can update their own sleep logs" ON public.sleep_logs;
DROP POLICY IF EXISTS "Users can delete their own sleep logs" ON public.sleep_logs;

CREATE POLICY "Users can view their own sleep logs"
    ON public.sleep_logs FOR SELECT
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can insert their own sleep logs"
    ON public.sleep_logs FOR INSERT
    WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY "Users can update their own sleep logs"
    ON public.sleep_logs FOR UPDATE
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can delete their own sleep logs"
    ON public.sleep_logs FOR DELETE
    USING (auth.uid()::text = user_id::text);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_sleep_logs_user_id ON public.sleep_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_sleep_logs_timestamp ON public.sleep_logs(timestamp DESC);

-- ============================================================================
-- WATER LOGS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.water_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL,
    drink_type TEXT NOT NULL DEFAULT 'water',
    timestamp BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS Policy for water_logs
ALTER TABLE public.water_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own water logs" ON public.water_logs;
DROP POLICY IF EXISTS "Users can insert their own water logs" ON public.water_logs;
DROP POLICY IF EXISTS "Users can update their own water logs" ON public.water_logs;
DROP POLICY IF EXISTS "Users can delete their own water logs" ON public.water_logs;

CREATE POLICY "Users can view their own water logs"
    ON public.water_logs FOR SELECT
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can insert their own water logs"
    ON public.water_logs FOR INSERT
    WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY "Users can update their own water logs"
    ON public.water_logs FOR UPDATE
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can delete their own water logs"
    ON public.water_logs FOR DELETE
    USING (auth.uid()::text = user_id::text);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_water_logs_user_id ON public.water_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_water_logs_timestamp ON public.water_logs(timestamp DESC);

-- ============================================================================
-- FINANCIAL LOGS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.financial_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('income', 'expense')),
    amount DECIMAL(15,2) NOT NULL,
    category TEXT NOT NULL,
    note TEXT DEFAULT '',
    timestamp BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS Policy for financial_logs
ALTER TABLE public.financial_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own financial logs" ON public.financial_logs;
DROP POLICY IF EXISTS "Users can insert their own financial logs" ON public.financial_logs;
DROP POLICY IF EXISTS "Users can update their own financial logs" ON public.financial_logs;
DROP POLICY IF EXISTS "Users can delete their own financial logs" ON public.financial_logs;

CREATE POLICY "Users can view their own financial logs"
    ON public.financial_logs FOR SELECT
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can insert their own financial logs"
    ON public.financial_logs FOR INSERT
    WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY "Users can update their own financial logs"
    ON public.financial_logs FOR UPDATE
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can delete their own financial logs"
    ON public.financial_logs FOR DELETE
    USING (auth.uid()::text = user_id::text);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_financial_logs_user_id ON public.financial_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_financial_logs_timestamp ON public.financial_logs(timestamp DESC);

-- ============================================================================
-- MOOD LOGS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.mood_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    mood TEXT NOT NULL,
    emoji TEXT NOT NULL,
    note TEXT DEFAULT '',
    timestamp BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS Policy for mood_logs
ALTER TABLE public.mood_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own mood logs" ON public.mood_logs;
DROP POLICY IF EXISTS "Users can insert their own mood logs" ON public.mood_logs;
DROP POLICY IF EXISTS "Users can update their own mood logs" ON public.mood_logs;
DROP POLICY IF EXISTS "Users can delete their own mood logs" ON public.mood_logs;

CREATE POLICY "Users can view their own mood logs"
    ON public.mood_logs FOR SELECT
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can insert their own mood logs"
    ON public.mood_logs FOR INSERT
    WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY "Users can update their own mood logs"
    ON public.mood_logs FOR UPDATE
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can delete their own mood logs"
    ON public.mood_logs FOR DELETE
    USING (auth.uid()::text = user_id::text);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_mood_logs_user_id ON public.mood_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_mood_logs_timestamp ON public.mood_logs(timestamp DESC);

-- ============================================================================
-- STEPS LOGS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.steps_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    log_date DATE NOT NULL,
    total_steps INTEGER NOT NULL DEFAULT 0,
    session_steps INTEGER NOT NULL DEFAULT 0,
    goal_steps INTEGER NOT NULL DEFAULT 10000,
    distance_km DECIMAL(10,3) NOT NULL DEFAULT 0,
    calories_kcal DECIMAL(10,2) NOT NULL DEFAULT 0,
    source TEXT NOT NULL DEFAULT 'mobile_sensor',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, log_date)
);

-- RLS Policy for steps_logs
ALTER TABLE public.steps_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own steps logs" ON public.steps_logs;
DROP POLICY IF EXISTS "Users can insert their own steps logs" ON public.steps_logs;
DROP POLICY IF EXISTS "Users can update their own steps logs" ON public.steps_logs;
DROP POLICY IF EXISTS "Users can delete their own steps logs" ON public.steps_logs;

CREATE POLICY "Users can view their own steps logs"
    ON public.steps_logs FOR SELECT
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can insert their own steps logs"
    ON public.steps_logs FOR INSERT
    WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY "Users can update their own steps logs"
    ON public.steps_logs FOR UPDATE
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can delete their own steps logs"
    ON public.steps_logs FOR DELETE
    USING (auth.uid()::text = user_id::text);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_steps_logs_user_id ON public.steps_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_steps_logs_log_date ON public.steps_logs(log_date DESC);

-- ============================================================================
-- GRANT PERMISSIONS
-- ============================================================================
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- ============================================================================
-- DONE!
-- ============================================================================
-- After running this SQL:
-- 1. Go to Authentication > Settings
-- 2. Enable email confirmation if desired
-- 3. Your app will now sync data to Supabase!

