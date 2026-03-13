/**
 * Local SQLite Database Setup for LifeLog360
 * Offline-first architecture with sync tracking
 */

import * as SQLite from 'expo-sqlite';

const DATABASE_NAME = 'lifelog_local.db';

let db: SQLite.SQLiteDatabase | null = null;
let openingPromise: Promise<SQLite.SQLiteDatabase> | null = null;
let isInitialized = false;
let initializingPromise: Promise<void> | null = null;

async function openDatabaseConnection(): Promise<SQLite.SQLiteDatabase> {
  const database = await SQLite.openDatabaseAsync(DATABASE_NAME);
  await database.execAsync('PRAGMA foreign_keys = ON;');
  return database;
}

async function isDatabaseHealthy(database: SQLite.SQLiteDatabase): Promise<boolean> {
  try {
    await database.getFirstAsync<{ ok: number }>('SELECT 1 as ok');
    return true;
  } catch {
    return false;
  }
}

/**
 * Get or create the database connection
 */
export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) {
    const healthy = await isDatabaseHealthy(db);
    if (healthy) {
      return db;
    }

    // Drop stale handle and reopen.
    db = null;
  }

  if (openingPromise) {
    return openingPromise;
  }

  openingPromise = openDatabaseConnection()
    .then((database) => {
      db = database;
      return database;
    })
    .finally(() => {
      openingPromise = null;
    });

  return openingPromise;
}

/**
 * Initialize all database tables
 * Each table has a `synced` column: 0 = not synced, 1 = synced
 */
export async function initializeDatabase(): Promise<void> {
  if (isInitialized) {
    return;
  }

  if (initializingPromise) {
    await initializingPromise;
    return;
  }

  initializingPromise = (async () => {
    const database = await getDatabase();

    // Create all tables in a single transaction
    await database.execAsync(`
    -- Users table (synced from Supabase Auth)
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      created_at TEXT NOT NULL,
      synced INTEGER DEFAULT 1
    );
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email COLLATE NOCASE);

    -- Habits table
    CREATE TABLE IF NOT EXISTS habits (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      color TEXT,
      icon TEXT,
      category TEXT,
      frequency_type TEXT NOT NULL,
      frequency_data TEXT NOT NULL DEFAULT '{}',
      reminder_time TEXT,
      show_streaks INTEGER NOT NULL DEFAULT 1,
      is_archived INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      synced INTEGER DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_habits_user ON habits(user_id);
    CREATE INDEX IF NOT EXISTS idx_habits_synced ON habits(synced);

    -- Habit logs table
    CREATE TABLE IF NOT EXISTS habit_logs (
      id TEXT PRIMARY KEY,
      habit_id TEXT NOT NULL,
      completed_date TEXT NOT NULL,
      note TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      synced INTEGER DEFAULT 0,
      UNIQUE(habit_id, completed_date),
      FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_habit_logs_habit ON habit_logs(habit_id);
    CREATE INDEX IF NOT EXISTS idx_habit_logs_synced ON habit_logs(synced);

    -- Habit achievements table
    CREATE TABLE IF NOT EXISTS habit_achievements (
      id TEXT PRIMARY KEY,
      habit_id TEXT NOT NULL,
      type TEXT NOT NULL,
      achieved_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      synced INTEGER DEFAULT 0,
      UNIQUE(habit_id, type),
      FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_habit_achievements_synced ON habit_achievements(synced);

    -- Daily notes table
    CREATE TABLE IF NOT EXISTS daily_notes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      images TEXT DEFAULT '[]',
      mood_emoji TEXT,
      tags TEXT DEFAULT '[]',
      is_premium INTEGER DEFAULT 0,
      pinned INTEGER DEFAULT 0,
      is_locked INTEGER DEFAULT 0,
      synced INTEGER DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_daily_notes_user ON daily_notes(user_id);
    CREATE INDEX IF NOT EXISTS idx_daily_notes_synced ON daily_notes(synced);

    -- Sleep logs table
    CREATE TABLE IF NOT EXISTS sleep_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      hours REAL NOT NULL,
      quality TEXT NOT NULL,
      notes TEXT DEFAULT '',
      timestamp INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      synced INTEGER DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_sleep_logs_user ON sleep_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_sleep_logs_synced ON sleep_logs(synced);

    -- Water logs table
    CREATE TABLE IF NOT EXISTS water_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      amount REAL NOT NULL,
      drink_type TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      synced INTEGER DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_water_logs_user ON water_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_water_logs_synced ON water_logs(synced);

    -- Financial logs table
    CREATE TABLE IF NOT EXISTS financial_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      transaction_type TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      note TEXT DEFAULT '',
      timestamp INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      synced INTEGER DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_financial_logs_user ON financial_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_financial_logs_synced ON financial_logs(synced);

    -- Mood logs table
    CREATE TABLE IF NOT EXISTS mood_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      mood TEXT NOT NULL,
      emoji TEXT NOT NULL,
      note TEXT DEFAULT '',
      timestamp INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      synced INTEGER DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_mood_logs_user ON mood_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_mood_logs_synced ON mood_logs(synced);

    -- Steps logs table
    CREATE TABLE IF NOT EXISTS steps_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      log_date TEXT NOT NULL,
      total_steps INTEGER NOT NULL DEFAULT 0,
      session_steps INTEGER NOT NULL DEFAULT 0,
      goal_steps INTEGER NOT NULL DEFAULT 10000,
      distance_km REAL NOT NULL DEFAULT 0,
      calories_kcal REAL NOT NULL DEFAULT 0,
      source TEXT NOT NULL DEFAULT 'mobile_sensor',
      created_at TEXT NOT NULL,
      updated_at TEXT,
      synced INTEGER DEFAULT 0,
      UNIQUE(user_id, log_date),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_steps_logs_user ON steps_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_steps_logs_synced ON steps_logs(synced);

    -- Sync queue table for tracking failed syncs
    CREATE TABLE IF NOT EXISTS sync_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      table_name TEXT NOT NULL,
      record_id TEXT NOT NULL,
      operation TEXT NOT NULL,
      payload TEXT NOT NULL,
      retry_count INTEGER DEFAULT 0,
      last_error TEXT,
      created_at TEXT NOT NULL,
      UNIQUE(table_name, record_id, operation)
    );
    CREATE INDEX IF NOT EXISTS idx_sync_queue_table ON sync_queue(table_name);
    `);

    isInitialized = true;
    console.log('[SQLite] Database initialized successfully');
  })();

  try {
    await initializingPromise;
  } finally {
    initializingPromise = null;
  }
}

/**
 * Get unsynced records count for each table
 */
export async function getUnsyncedCounts(): Promise<Record<string, number>> {
  const database = await getDatabase();
  const tables = [
    'habits', 'habit_logs', 'habit_achievements',
    'daily_notes', 'sleep_logs', 'water_logs',
    'financial_logs', 'mood_logs', 'steps_logs'
  ];
  
  const counts: Record<string, number> = {};
  
  for (const table of tables) {
    const result = await database.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM ${table} WHERE synced = 0`
    );
    counts[table] = result?.count ?? 0;
  }
  
  return counts;
}

/**
 * Mark records as synced
 */
export async function markAsSynced(
  tableName: string,
  ids: string[]
): Promise<void> {
  if (ids.length === 0) return;
  
  const database = await getDatabase();
  const placeholders = ids.map(() => '?').join(',');
  
  await database.runAsync(
    `UPDATE ${tableName} SET synced = 1, updated_at = ? WHERE id IN (${placeholders})`,
    [new Date().toISOString(), ...ids]
  );
}

/**
 * Get unsynced records from a table
 */
export async function getUnsyncedRecords<T>(
  tableName: string,
  limit: number = 50
): Promise<T[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<T>(
    `SELECT * FROM ${tableName} WHERE synced = 0 LIMIT ?`,
    [limit]
  );
  return rows;
}

/**
 * Clear all local data (for logout)
 */
export async function clearAllData(): Promise<void> {
  const database = await getDatabase();
  
  await database.execAsync(`
    DELETE FROM sync_queue;
    DELETE FROM steps_logs;
    DELETE FROM mood_logs;
    DELETE FROM financial_logs;
    DELETE FROM water_logs;
    DELETE FROM sleep_logs;
    DELETE FROM daily_notes;
    DELETE FROM habit_achievements;
    DELETE FROM habit_logs;
    DELETE FROM habits;
    DELETE FROM users;
  `);
  
  console.log('[SQLite] All local data cleared');
}

/**
 * Add item to sync queue for retry later
 */
export async function addToSyncQueue(
  tableName: string,
  recordId: string,
  operation: 'insert' | 'update' | 'delete',
  payload: Record<string, unknown>,
  error?: string
): Promise<void> {
  const database = await getDatabase();
  
  await database.runAsync(
    `INSERT OR REPLACE INTO sync_queue (table_name, record_id, operation, payload, last_error, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [tableName, recordId, operation, JSON.stringify(payload), error ?? null, new Date().toISOString()]
  );
}

/**
 * Remove item from sync queue
 */
export async function removeFromSyncQueue(
  tableName: string,
  recordId: string
): Promise<void> {
  const database = await getDatabase();
  
  await database.runAsync(
    'DELETE FROM sync_queue WHERE table_name = ? AND record_id = ?',
    [tableName, recordId]
  );
}

/**
 * Generate a UUID v4
 */
export function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Get current ISO timestamp
 */
export function nowISO(): string {
  return new Date().toISOString();
}
