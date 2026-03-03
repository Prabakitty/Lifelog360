-- Migration: Add image support and enhanced features to daily_notes
-- Date: 2026-02-22

-- Add new columns to daily_notes for image support
ALTER TABLE daily_notes ADD COLUMN IF NOT EXISTS images JSONB DEFAULT '[]'::jsonb;
ALTER TABLE daily_notes ADD COLUMN IF NOT EXISTS mood_emoji VARCHAR(10);
ALTER TABLE daily_notes ADD COLUMN IF NOT EXISTS tags TEXT[];
ALTER TABLE daily_notes ADD COLUMN IF NOT EXISTS is_premium BOOLEAN DEFAULT FALSE;

-- Create indexes for faster queries (only if columns exist)
CREATE INDEX IF NOT EXISTS idx_daily_notes_tags ON daily_notes USING GIN(tags);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'daily_notes'
          AND column_name = 'timestamp'
    ) THEN
        CREATE INDEX IF NOT EXISTS idx_daily_notes_user_timestamp
            ON daily_notes(user_id, "timestamp" DESC);
    END IF;

    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'daily_notes'
          AND column_name = 'created_at'
    ) THEN
        CREATE INDEX IF NOT EXISTS idx_daily_notes_created
            ON daily_notes(created_at DESC);
    END IF;
END
$$;

-- Create storage bucket for daily log images in Supabase Storage
-- Note: This needs to be run in Supabase SQL editor or via Supabase client
-- Images will be stored in Supabase Storage bucket: 'daily-log-images'

-- Storage usage tracking table
CREATE TABLE IF NOT EXISTS user_storage_usage (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL UNIQUE,
    total_bytes BIGINT DEFAULT 0,
    image_count INTEGER DEFAULT 0,
    last_updated TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create index for user lookup
CREATE INDEX IF NOT EXISTS idx_storage_user_id ON user_storage_usage(user_id);

-- Function to update storage usage
CREATE OR REPLACE FUNCTION update_user_storage()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO user_storage_usage (user_id, total_bytes, image_count, last_updated)
    VALUES (NEW.user_id, 0, 0, NOW())
    ON CONFLICT (user_id) 
    DO UPDATE SET last_updated = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to track storage usage
CREATE TRIGGER trigger_update_storage
AFTER INSERT OR UPDATE ON daily_notes
FOR EACH ROW
EXECUTE FUNCTION update_user_storage();

COMMENT ON TABLE daily_notes IS 'Enhanced daily logs with image support, mood tracking, and tags';
COMMENT ON COLUMN daily_notes.images IS 'Array of image URLs stored in Supabase Storage';
COMMENT ON COLUMN daily_notes.mood_emoji IS 'Emoji representing mood for the day';
COMMENT ON COLUMN daily_notes.tags IS 'Tags for categorization (work, personal, health, etc.)';
COMMENT ON COLUMN daily_notes.is_premium IS 'Indicates if this is a premium feature log entry';
