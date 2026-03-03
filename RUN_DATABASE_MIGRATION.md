# 🚨 CRITICAL: Run Database Migration First!

## Problem
Your backend is showing this error:
```
⚠ Warning: Could not initialize database: column "tags" does not exist
```

This happens because the new database columns haven't been added yet.

## Solution: Run the Database Migration

### Step 1: Open Supabase Dashboard
1. Go to: https://supabase.com/dashboard
2. Select your project: **LifeLog 360**
3. Click on **SQL Editor** in the left sidebar

### Step 2: Run the Migration SQL
1. Open the file: `sql/002_daily_logs_images.sql`
2. **Copy ALL the content** from that file
3. In Supabase SQL Editor:
   - Paste the SQL code
   - Click **Run** button (or press Ctrl+Enter)

### Step 3: Verify Success
You should see:
- ✅ Success message in SQL Editor
- No error messages

The migration adds these columns to `daily_notes` table:
- `images` (JSONB) - for storing image data
- `mood_emoji` (VARCHAR) - for mood tracking
- `tags` (TEXT[]) - for categorization
- `is_premium` (BOOLEAN) - for premium features

### Step 4: Restart Backend
After running the migration:

```powershell
# Press Ctrl+C to stop the backend if running
# Then restart:
npm run backend
```

You should now see:
```
INFO:     Application startup complete.
```
(No more warnings about missing columns!)

### Step 5: Reload App
In the Expo terminal, press `r` to reload the app on your device.

---

## Quick Copy-Paste Version

**File to copy:** `sql/002_daily_logs_images.sql`

**Where to paste:** Supabase Dashboard → SQL Editor → Run

**What it does:**
- Adds 4 new columns to daily_notes table
- Creates indexes for performance
- Creates storage tracking table

---

## After Migration Works

You'll be able to:
- ✅ Add images to logs
- ✅ Select mood emojis
- ✅ Add tags
- ✅ View in gallery mode
- ✅ See calendar view
- ✅ All features working!

---

**இப்போ முதல்ல இந்த migration run பண்ணுங்க! அப்புறம் எல்லாம் work ஆகும்!** 🚀
