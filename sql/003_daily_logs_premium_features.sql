-- ================================================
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

COMMENT ON COLUMN daily_notes.pinned IS 'True if log is pinned to top of timeline';
COMMENT ON COLUMN daily_notes.is_locked IS 'True if log requires biometric authentication to view';
