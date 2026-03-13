/**
 * Database Entity Types for LifeLog360
 * These mirror the Supabase PostgreSQL schema
 */

// Base interfaces with sync tracking
export interface SyncableEntity {
  id: string;
  synced: number; // 0 = not synced, 1 = synced
  created_at: string;
  updated_at?: string;
}

// User entity
export interface LocalUser {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
}

// Habit entity
export interface LocalHabit extends SyncableEntity {
  user_id: string;
  title: string;
  description: string | null;
  color: string | null;
  icon: string | null;
  category: string | null;
  frequency_type: string;
  frequency_data: string; // JSON string
  reminder_time: string | null;
  show_streaks: number;
  is_archived: number;
}

// Habit log entity
export interface LocalHabitLog extends SyncableEntity {
  habit_id: string;
  completed_date: string;
  note: string | null;
}

// Habit achievement entity
export interface LocalHabitAchievement extends SyncableEntity {
  habit_id: string;
  type: string;
  achieved_at: string;
}

// Daily notes entity
export interface LocalDailyNote extends SyncableEntity {
  user_id: string;
  title: string;
  content: string;
  timestamp: number;
  images: string; // JSON array string
  mood_emoji: string | null;
  tags: string; // JSON array string
  is_premium: number;
  pinned: number;
  is_locked: number;
}

// Sleep log entity
export interface LocalSleepLog extends SyncableEntity {
  user_id: string;
  hours: number;
  quality: string;
  notes: string;
  timestamp: number;
}

// Water log entity
export interface LocalWaterLog extends SyncableEntity {
  user_id: string;
  amount: number;
  drink_type: string;
  timestamp: number;
}

// Financial log entity
export interface LocalFinancialLog extends SyncableEntity {
  user_id: string;
  transaction_type: string;
  amount: number;
  category: string;
  note: string;
  timestamp: number;
}

// Mood log entity
export interface LocalMoodLog extends SyncableEntity {
  user_id: string;
  mood: string;
  emoji: string;
  note: string;
  timestamp: number;
}

// Steps log entity
export interface LocalStepsLog extends SyncableEntity {
  user_id: string;
  log_date: string;
  total_steps: number;
  session_steps: number;
  goal_steps: number;
  distance_km: number;
  calories_kcal: number;
  source: string;
}

// Sync status type
export type SyncStatus = 'idle' | 'syncing' | 'success' | 'error';

// Sync result type
export interface SyncResult {
  tableName: string;
  synced: number;
  failed: number;
  errors: string[];
}

// Network status type
export interface NetworkStatus {
  isConnected: boolean;
  isInternetReachable: boolean | null;
  type: string;
}

// Type aliases for cleaner imports (without Local prefix)
export type SleepLog = LocalSleepLog;
export type WaterLog = LocalWaterLog;
export type MoodLog = LocalMoodLog;
export type StepsLog = LocalStepsLog;
export type FinancialLog = LocalFinancialLog;
export type DailyNote = LocalDailyNote;
export type Habit = LocalHabit;
export type HabitLog = LocalHabitLog;
export type HabitAchievement = LocalHabitAchievement;
