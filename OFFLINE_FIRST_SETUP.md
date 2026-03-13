# LifeLog360 - Offline-First Hybrid Architecture Setup

## Overview

This app now uses an **offline-first hybrid architecture** that:
- Works completely **offline** using local SQLite database
- Syncs to **Supabase cloud** when online
- Uses **Supabase Auth** for user authentication (with offline fallback)

## Quick Start

### 1. Set Up Supabase Tables

Run the SQL migration in your Supabase dashboard:

1. Go to [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Select your project: `wqwsnshzqtggiaxqtfor`
3. Go to **SQL Editor**
4. Copy and paste the contents of `sql/006_supabase_hybrid_schema.sql`
5. Click **Run**

### 2. Start the App

```bash
npx expo start
```

The app will:
1. Initialize local SQLite database (`lifelog_local.db`)
2. Check network connectivity
3. Authenticate via Supabase (or offline fallback)
4. Load data from local database
5. Sync to cloud when online

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        React Native App                      │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌─────────────────┐    ┌─────────────────┐                  │
│  │   UI Screens    │───▶│     Hooks       │                  │
│  │  - Trackers     │    │  - useHabits    │                  │
│  │  - Habits       │    │  - useHybridAuth│                  │
│  │  - Daily Notes  │    │  - useOfflineSync│                 │
│  └─────────────────┘    └────────┬────────┘                  │
│                                  │                            │
│                    ┌─────────────▼─────────────┐              │
│                    │     Local Services        │              │
│                    │  - localHabitService      │              │
│                    │  - localTrackerService    │              │
│                    │  - localNotesService      │              │
│                    │  - hybridAuthService      │              │
│                    └─────────────┬─────────────┘              │
│                                  │                            │
│         ┌────────────────────────┼────────────────────────┐   │
│         │                        │                        │   │
│         ▼                        ▼                        │   │
│  ┌────────────────┐      ┌────────────────┐               │   │
│  │  Local SQLite  │      │   Sync Engine  │───────────────┼──▶│ Supabase Cloud
│  │  (expo-sqlite) │◀────▶│  (syncService) │               │   │
│  └────────────────┘      └────────────────┘               │   │
│                                                            │   │
└────────────────────────────────────────────────────────────┘
```

## Files Structure

```
src/
├── database/
│   ├── types.ts          # Entity types with sync tracking
│   ├── sqlite.ts         # SQLite connection & table creation
│   └── index.ts          # Exports
├── services/
│   ├── supabase.ts       # Supabase client configuration
│   ├── syncService.ts    # Bidirectional sync engine
│   ├── networkService.ts # Network connectivity detection
│   ├── localHabitService.ts    # Habit CRUD (offline-first)
│   ├── localTrackerService.ts  # Tracker logs CRUD
│   ├── localNotesService.ts    # Daily notes CRUD
│   ├── hybridAuthService.ts    # Auth (Supabase + offline)
│   └── index.ts          # Exports
├── hooks/
│   ├── useOfflineSync.ts # Auto-sync hook
│   ├── useHybridAuth.ts  # Auth state hook
│   └── index.ts          # Exports
├── contexts/
│   ├── AuthContext.tsx   # Auth context provider
│   └── index.ts          # Exports
├── components/
│   ├── SyncStatusIndicator.tsx # Sync status UI
│   └── index.ts          # Exports
└── index.ts              # Main exports
```

## How Sync Works

### Write Operations (Save Data)
1. Data is saved to **local SQLite** with `synced = 0`
2. UI updates immediately (no waiting for network)
3. If online, sync engine pushes to Supabase
4. On success, updates `synced = 1`

### Read Operations (Load Data)
1. Data is always read from **local SQLite**
2. Background sync pulls new data from Supabase
3. UI refreshes with merged data

### Offline Mode
1. App detects offline state via NetInfo
2. All operations work normally (local SQLite)
3. Changes are queued with `synced = 0`
4. When back online, auto-sync pushes pending changes

## Local Database Tables

| Table | Description |
|-------|-------------|
| `users` | User profiles (offline auth fallback) |
| `habits` | Habit definitions |
| `habit_logs` | Habit completion records |
| `habit_achievements` | Achievement badges |
| `daily_notes` | Daily journal entries |
| `sleep_logs` | Sleep tracking |
| `water_logs` | Water intake |
| `mood_logs` | Mood tracking |
| `steps_logs` | Step counting |
| `financial_logs` | Income/expense tracking |
| `sync_queue` | Failed sync retry queue |

All tables have a `synced` column (0 = pending, 1 = synced).

## UI Indicators

### Offline Banner
When offline, screens show an amber banner:
```
⛅ Offline Mode - Data saved locally
```

### Sync Status
The `SyncStatusIndicator` component shows:
- 🔄 Syncing...
- ⛅ Offline
- ✅ Synced
- ❌ Sync Error

## API Reference

### Auth
```typescript
import { useHybridAuth } from '@/src/hooks/useHybridAuth';

const { user, session, isOffline, signIn, signUp, signOut } = useHybridAuth();
```

### Sync
```typescript
import { useOfflineSync } from '@/src/hooks/useOfflineSync';

const { syncStatus, isSyncing, triggerSync, unsyncedCount } = useOfflineSync();
```

### Data Services
```typescript
import { 
  SleepLogService,
  WaterLogService, 
  MoodLogService,
  StepsLogService,
  FinancialLogService 
} from '@/src/services/localTrackerService';

// Create
const log = await SleepLogService.create(userId, { hours: 7.5, quality: 'good' });

// Read
const logs = await SleepLogService.getAll(userId);

// Update
await SleepLogService.update(logId, { hours: 8 });

// Delete
await SleepLogService.delete(logId);
```

## Supabase Configuration

**Project URL:** `https://wqwsnshzqtggiaxqtfor.supabase.co`

**Anon Key:** Configured in `src/services/supabase.ts`

## Testing

### Test Offline Mode
1. Turn on Airplane Mode
2. Add/Edit data in any tracker
3. Verify data persists
4. Turn off Airplane Mode
5. Verify sync indicator shows "Syncing..."
6. Check Supabase dashboard for data

### Test Online Mode
1. Ensure connected to internet
2. Add data
3. Check Supabase dashboard immediately
4. Verify data appears in cloud

## Troubleshooting

### Data Not Syncing
1. Check network connection
2. Look for console logs: `[Sync] ...`
3. Check `sync_queue` table for failed items
4. Verify Supabase RLS policies

### Auth Issues
1. Check Supabase dashboard for user
2. Verify email confirmation settings
3. Check console for auth errors

### Database Errors
1. Clear app data and reinstall
2. Check SQLite console logs
3. Verify table schema matches

## Migration from Old Backend

The old Python FastAPI backend at `backend-api/` is no longer required.
All data operations now use:
- **Local:** expo-sqlite (`lifelog_local.db`)
- **Cloud:** Supabase PostgreSQL

Previous users will need to re-register with the new Supabase auth system.
