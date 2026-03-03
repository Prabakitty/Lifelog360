-- ================================================
-- RUN THIS IN SUPABASE SQL EDITOR
-- Daily Logs Premium Features Migration
-- Adds 'pinned' and 'is_locked' columns for premium functionality
-- ================================================

-- Add pinned column for prioritized logs (pinned logs appear at top)
ALTER TABLE daily_notes
ADD COLUMN IF NOT EXISTS pinned BOOLEAN DEFAULT FALSE;

-- Add is_locked column for biometric-protected logs
ALTER TABLE daily_notes
ADD COLUMN IF NOT EXISTS is_locked BOOLEAN DEFAULT FALSE;

-- Create index on pinned column for optimized sorting (pinned first, then by timestamp desc)
CREATE INDEX IF NOT EXISTS idx_daily_notes_pinned_timestamp
ON daily_notes (user_id, pinned DESC, timestamp DESC);

-- Create partial index for locked logs queries
CREATE INDEX IF NOT EXISTS idx_daily_notes_locked
ON daily_notes (user_id, is_locked)
WHERE is_locked = TRUE;

-- Update existing premium logs to enable pin feature (if any)
-- (No-op if no is_premium=true logs exist)
UPDATE daily_notes
SET pinned = FALSE
WHERE is_premium = TRUE AND pinned IS NULL;

-- Verify columns were added
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'daily_notes' 
  AND column_name IN ('pinned', 'is_locked')
ORDER BY column_name;
