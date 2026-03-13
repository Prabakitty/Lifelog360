/**
 * Local Tracker Service for LifeLog360
 * Handles daily logs: Sleep, Water, Mood, Steps, Financial with offline-first approach
 */

import { generateId, getDatabase, nowISO } from '../database/sqlite';
import type {
    LocalFinancialLog,
    LocalMoodLog,
    LocalSleepLog,
    LocalStepsLog,
    LocalWaterLog,
} from '../database/types';

// ============================================================================
// SLEEP LOGS
// ============================================================================

export interface CreateSleepLogInput {
  user_id: string;
  hours: number;
  quality: string;
  notes?: string;
  timestamp?: number;
}

/**
 * Create a sleep log
 */
export async function createSleepLog(input: CreateSleepLogInput): Promise<LocalSleepLog> {
  const database = await getDatabase();
  const id = generateId();
  const now = nowISO();

  const log: LocalSleepLog = {
    id,
    user_id: input.user_id,
    hours: input.hours,
    quality: input.quality,
    notes: input.notes ?? '',
    timestamp: input.timestamp ?? Date.now(),
    created_at: now,
    synced: 0,
  };

  await database.runAsync(
    `INSERT INTO sleep_logs (id, user_id, hours, quality, notes, timestamp, created_at, synced)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [log.id, log.user_id, log.hours, log.quality, log.notes, log.timestamp, log.created_at, log.synced]
  );

  console.log('[LocalTrackerService] Created sleep log:', log.hours, 'hours');
  return log;
}

/**
 * Get sleep logs for a user
 */
export async function getSleepLogs(
  userId: string,
  limit: number = 30
): Promise<LocalSleepLog[]> {
  const database = await getDatabase();
  return database.getAllAsync<LocalSleepLog>(
    `SELECT * FROM sleep_logs WHERE user_id = ? ORDER BY timestamp DESC LIMIT ?`,
    [userId, limit]
  );
}

/**
 * Get sleep logs for a date range
 */
export async function getSleepLogsByDateRange(
  userId: string,
  startTimestamp: number,
  endTimestamp: number
): Promise<LocalSleepLog[]> {
  const database = await getDatabase();
  return database.getAllAsync<LocalSleepLog>(
    `SELECT * FROM sleep_logs WHERE user_id = ? AND timestamp >= ? AND timestamp <= ? ORDER BY timestamp DESC`,
    [userId, startTimestamp, endTimestamp]
  );
}

/**
 * Get today's sleep log
 */
export async function getTodaySleepLog(userId: string): Promise<LocalSleepLog | null> {
  const database = await getDatabase();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startOfDay = today.getTime();
  const endOfDay = startOfDay + 24 * 60 * 60 * 1000 - 1;

  return database.getFirstAsync<LocalSleepLog>(
    `SELECT * FROM sleep_logs WHERE user_id = ? AND timestamp >= ? AND timestamp <= ? ORDER BY timestamp DESC LIMIT 1`,
    [userId, startOfDay, endOfDay]
  );
}

/**
 * Delete a sleep log
 */
export async function deleteSleepLog(logId: string): Promise<boolean> {
  const database = await getDatabase();
  await database.runAsync(`DELETE FROM sleep_logs WHERE id = ?`, [logId]);
  return true;
}

// ============================================================================
// WATER LOGS
// ============================================================================

export interface CreateWaterLogInput {
  user_id: string;
  amount: number;
  drink_type: string;
  timestamp?: number;
}

/**
 * Create a water log
 */
export async function createWaterLog(input: CreateWaterLogInput): Promise<LocalWaterLog> {
  const database = await getDatabase();
  const id = generateId();
  const now = nowISO();

  const log: LocalWaterLog = {
    id,
    user_id: input.user_id,
    amount: input.amount,
    drink_type: input.drink_type,
    timestamp: input.timestamp ?? Date.now(),
    created_at: now,
    synced: 0,
  };

  await database.runAsync(
    `INSERT INTO water_logs (id, user_id, amount, drink_type, timestamp, created_at, synced)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [log.id, log.user_id, log.amount, log.drink_type, log.timestamp, log.created_at, log.synced]
  );

  console.log('[LocalTrackerService] Created water log:', log.amount, 'ml');
  return log;
}

/**
 * Get water logs for a user
 */
export async function getWaterLogs(
  userId: string,
  limit: number = 50
): Promise<LocalWaterLog[]> {
  const database = await getDatabase();
  return database.getAllAsync<LocalWaterLog>(
    `SELECT * FROM water_logs WHERE user_id = ? ORDER BY timestamp DESC LIMIT ?`,
    [userId, limit]
  );
}

/**
 * Get today's water total
 */
export async function getTodayWaterTotal(userId: string): Promise<number> {
  const database = await getDatabase();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startOfDay = today.getTime();
  const endOfDay = startOfDay + 24 * 60 * 60 * 1000 - 1;

  const result = await database.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total FROM water_logs WHERE user_id = ? AND timestamp >= ? AND timestamp <= ?`,
    [userId, startOfDay, endOfDay]
  );

  return result?.total ?? 0;
}

/**
 * Get today's water logs
 */
export async function getTodayWaterLogs(userId: string): Promise<LocalWaterLog[]> {
  const database = await getDatabase();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startOfDay = today.getTime();
  const endOfDay = startOfDay + 24 * 60 * 60 * 1000 - 1;

  return database.getAllAsync<LocalWaterLog>(
    `SELECT * FROM water_logs WHERE user_id = ? AND timestamp >= ? AND timestamp <= ? ORDER BY timestamp DESC`,
    [userId, startOfDay, endOfDay]
  );
}

/**
 * Delete a water log
 */
export async function deleteWaterLog(logId: string): Promise<boolean> {
  const database = await getDatabase();
  await database.runAsync(`DELETE FROM water_logs WHERE id = ?`, [logId]);
  return true;
}

// ============================================================================
// MOOD LOGS
// ============================================================================

export interface CreateMoodLogInput {
  user_id: string;
  mood: string;
  emoji: string;
  note?: string;
  timestamp?: number;
}

/**
 * Create a mood log
 */
export async function createMoodLog(input: CreateMoodLogInput): Promise<LocalMoodLog> {
  const database = await getDatabase();
  const id = generateId();
  const now = nowISO();

  const log: LocalMoodLog = {
    id,
    user_id: input.user_id,
    mood: input.mood,
    emoji: input.emoji,
    note: input.note ?? '',
    timestamp: input.timestamp ?? Date.now(),
    created_at: now,
    synced: 0,
  };

  await database.runAsync(
    `INSERT INTO mood_logs (id, user_id, mood, emoji, note, timestamp, created_at, synced)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [log.id, log.user_id, log.mood, log.emoji, log.note, log.timestamp, log.created_at, log.synced]
  );

  console.log('[LocalTrackerService] Created mood log:', log.mood);
  return log;
}

/**
 * Get mood logs for a user
 */
export async function getMoodLogs(
  userId: string,
  limit: number = 30
): Promise<LocalMoodLog[]> {
  const database = await getDatabase();
  return database.getAllAsync<LocalMoodLog>(
    `SELECT * FROM mood_logs WHERE user_id = ? ORDER BY timestamp DESC LIMIT ?`,
    [userId, limit]
  );
}

/**
 * Get today's mood log
 */
export async function getTodayMoodLog(userId: string): Promise<LocalMoodLog | null> {
  const database = await getDatabase();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startOfDay = today.getTime();
  const endOfDay = startOfDay + 24 * 60 * 60 * 1000 - 1;

  return database.getFirstAsync<LocalMoodLog>(
    `SELECT * FROM mood_logs WHERE user_id = ? AND timestamp >= ? AND timestamp <= ? ORDER BY timestamp DESC LIMIT 1`,
    [userId, startOfDay, endOfDay]
  );
}

/**
 * Delete a mood log
 */
export async function deleteMoodLog(logId: string): Promise<boolean> {
  const database = await getDatabase();
  await database.runAsync(`DELETE FROM mood_logs WHERE id = ?`, [logId]);
  return true;
}

// ============================================================================
// STEPS LOGS
// ============================================================================

export interface CreateStepsLogInput {
  user_id: string;
  log_date: string; // YYYY-MM-DD
  total_steps: number;
  session_steps?: number;
  goal_steps?: number;
  distance_km?: number;
  calories_kcal?: number;
  source?: string;
}

/**
 * Create or update a steps log for a specific date
 */
export async function upsertStepsLog(input: CreateStepsLogInput): Promise<LocalStepsLog> {
  const database = await getDatabase();
  const now = nowISO();

  // Check if log exists for this date
  const existing = await database.getFirstAsync<LocalStepsLog>(
    `SELECT * FROM steps_logs WHERE user_id = ? AND log_date = ?`,
    [input.user_id, input.log_date]
  );

  if (existing) {
    // Update existing
    await database.runAsync(
      `UPDATE steps_logs SET
        total_steps = ?, session_steps = ?, goal_steps = ?,
        distance_km = ?, calories_kcal = ?, source = ?,
        updated_at = ?, synced = 0
       WHERE id = ?`,
      [
        input.total_steps,
        input.session_steps ?? existing.session_steps,
        input.goal_steps ?? existing.goal_steps,
        input.distance_km ?? existing.distance_km,
        input.calories_kcal ?? existing.calories_kcal,
        input.source ?? existing.source,
        now,
        existing.id,
      ]
    );

    const updated = await database.getFirstAsync<LocalStepsLog>(
      `SELECT * FROM steps_logs WHERE id = ?`,
      [existing.id]
    );
    console.log('[LocalTrackerService] Updated steps log:', input.total_steps, 'steps');
    return updated!;
  } else {
    // Create new
    const id = generateId();
    const log: LocalStepsLog = {
      id,
      user_id: input.user_id,
      log_date: input.log_date,
      total_steps: input.total_steps,
      session_steps: input.session_steps ?? 0,
      goal_steps: input.goal_steps ?? 10000,
      distance_km: input.distance_km ?? 0,
      calories_kcal: input.calories_kcal ?? 0,
      source: input.source ?? 'mobile_sensor',
      created_at: now,
      synced: 0,
    };

    await database.runAsync(
      `INSERT INTO steps_logs (
        id, user_id, log_date, total_steps, session_steps, goal_steps,
        distance_km, calories_kcal, source, created_at, updated_at, synced
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        log.id, log.user_id, log.log_date, log.total_steps, log.session_steps,
        log.goal_steps, log.distance_km, log.calories_kcal, log.source,
        log.created_at, now, log.synced,
      ]
    );

    console.log('[LocalTrackerService] Created steps log:', input.total_steps, 'steps');
    return log;
  }
}

/**
 * Get steps logs for a user
 */
export async function getStepsLogs(
  userId: string,
  limit: number = 30
): Promise<LocalStepsLog[]> {
  const database = await getDatabase();
  return database.getAllAsync<LocalStepsLog>(
    `SELECT * FROM steps_logs WHERE user_id = ? ORDER BY log_date DESC LIMIT ?`,
    [userId, limit]
  );
}

/**
 * Get today's steps log
 */
export async function getTodayStepsLog(userId: string): Promise<LocalStepsLog | null> {
  const database = await getDatabase();
  const today = new Date().toISOString().split('T')[0];

  return database.getFirstAsync<LocalStepsLog>(
    `SELECT * FROM steps_logs WHERE user_id = ? AND log_date = ?`,
    [userId, today]
  );
}

// ============================================================================
// FINANCIAL LOGS
// ============================================================================

export interface CreateFinancialLogInput {
  user_id: string;
  transaction_type: 'income' | 'expense';
  amount: number;
  category: string;
  note?: string;
  timestamp?: number;
}

/**
 * Create a financial log
 */
export async function createFinancialLog(input: CreateFinancialLogInput): Promise<LocalFinancialLog> {
  const database = await getDatabase();
  const id = generateId();
  const now = nowISO();

  const log: LocalFinancialLog = {
    id,
    user_id: input.user_id,
    transaction_type: input.transaction_type,
    amount: input.amount,
    category: input.category,
    note: input.note ?? '',
    timestamp: input.timestamp ?? Date.now(),
    created_at: now,
    synced: 0,
  };

  await database.runAsync(
    `INSERT INTO financial_logs (id, user_id, transaction_type, amount, category, note, timestamp, created_at, synced)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [log.id, log.user_id, log.transaction_type, log.amount, log.category, log.note, log.timestamp, log.created_at, log.synced]
  );

  console.log('[LocalTrackerService] Created financial log:', log.transaction_type, log.amount);
  return log;
}

/**
 * Get financial logs for a user
 */
export async function getFinancialLogs(
  userId: string,
  limit: number = 50
): Promise<LocalFinancialLog[]> {
  const database = await getDatabase();
  return database.getAllAsync<LocalFinancialLog>(
    `SELECT * FROM financial_logs WHERE user_id = ? ORDER BY timestamp DESC LIMIT ?`,
    [userId, limit]
  );
}

/**
 * Get financial summary for a date range
 */
export async function getFinancialSummary(
  userId: string,
  startTimestamp: number,
  endTimestamp: number
): Promise<{ totalIncome: number; totalExpense: number; balance: number }> {
  const database = await getDatabase();

  const income = await database.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total FROM financial_logs
     WHERE user_id = ? AND transaction_type = 'income' AND timestamp >= ? AND timestamp <= ?`,
    [userId, startTimestamp, endTimestamp]
  );

  const expense = await database.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total FROM financial_logs
     WHERE user_id = ? AND transaction_type = 'expense' AND timestamp >= ? AND timestamp <= ?`,
    [userId, startTimestamp, endTimestamp]
  );

  const totalIncome = income?.total ?? 0;
  const totalExpense = expense?.total ?? 0;

  return {
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
  };
}

/**
 * Get today's financial summary
 */
export async function getTodayFinancialSummary(
  userId: string
): Promise<{ totalIncome: number; totalExpense: number; balance: number }> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startOfDay = today.getTime();
  const endOfDay = startOfDay + 24 * 60 * 60 * 1000 - 1;

  return getFinancialSummary(userId, startOfDay, endOfDay);
}

/**
 * Delete a financial log
 */
export async function deleteFinancialLog(logId: string): Promise<boolean> {
  const database = await getDatabase();
  await database.runAsync(`DELETE FROM financial_logs WHERE id = ?`, [logId]);
  return true;
}

// ============================================================================
// DAILY SUMMARY
// ============================================================================

export interface DailySummary {
  date: string;
  sleepHours: number | null;
  sleepQuality: string | null;
  waterTotal: number;
  moodEmoji: string | null;
  mood: string | null;
  stepsTotal: number;
  income: number;
  expense: number;
}

/**
 * Get daily summary for a user
 */
export async function getDailySummary(userId: string, date: string): Promise<DailySummary> {
  const database = await getDatabase();

  // Parse date to get timestamp range
  const dateObj = new Date(date);
  dateObj.setHours(0, 0, 0, 0);
  const startOfDay = dateObj.getTime();
  const endOfDay = startOfDay + 24 * 60 * 60 * 1000 - 1;

  // Sleep
  const sleep = await database.getFirstAsync<{ hours: number; quality: string }>(
    `SELECT hours, quality FROM sleep_logs WHERE user_id = ? AND timestamp >= ? AND timestamp <= ? LIMIT 1`,
    [userId, startOfDay, endOfDay]
  );

  // Water
  const water = await database.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total FROM water_logs WHERE user_id = ? AND timestamp >= ? AND timestamp <= ?`,
    [userId, startOfDay, endOfDay]
  );

  // Mood
  const mood = await database.getFirstAsync<{ mood: string; emoji: string }>(
    `SELECT mood, emoji FROM mood_logs WHERE user_id = ? AND timestamp >= ? AND timestamp <= ? ORDER BY timestamp DESC LIMIT 1`,
    [userId, startOfDay, endOfDay]
  );

  // Steps
  const steps = await database.getFirstAsync<{ total_steps: number }>(
    `SELECT total_steps FROM steps_logs WHERE user_id = ? AND log_date = ?`,
    [userId, date]
  );

  // Financial
  const financial = await getFinancialSummary(userId, startOfDay, endOfDay);

  return {
    date,
    sleepHours: sleep?.hours ?? null,
    sleepQuality: sleep?.quality ?? null,
    waterTotal: water?.total ?? 0,
    moodEmoji: mood?.emoji ?? null,
    mood: mood?.mood ?? null,
    stepsTotal: steps?.total_steps ?? 0,
    income: financial.totalIncome,
    expense: financial.totalExpense,
  };
}

// ============================================================================
// SERVICE OBJECTS (for component imports)
// ============================================================================

export const SleepLogService = {
  create: (userId: string, data: Omit<CreateSleepLogInput, 'user_id'>) => 
    createSleepLog({ ...data, user_id: userId }),
  getAll: getSleepLogs,
  getByDateRange: getSleepLogsByDateRange,
  getToday: getTodaySleepLog,
  delete: deleteSleepLog,
  update: async (id: string, data: Partial<{hours: number; quality: string; notes: string}>) => {
    const database = await getDatabase();
    const updates: string[] = [];
    const values: (string | number)[] = [];
    
    if (data.hours !== undefined) { updates.push('hours = ?'); values.push(data.hours); }
    if (data.quality !== undefined) { updates.push('quality = ?'); values.push(data.quality); }
    if (data.notes !== undefined) { updates.push('notes = ?'); values.push(data.notes); }
    updates.push('synced = ?'); values.push(0);
    values.push(id);
    
    await database.runAsync(`UPDATE sleep_logs SET ${updates.join(', ')} WHERE id = ?`, values);
  },
};

export const WaterLogService = {
  create: (userId: string, data: Omit<CreateWaterLogInput, 'user_id'>) => 
    createWaterLog({ ...data, user_id: userId }),
  getAll: getWaterLogs,
  getToday: getTodayWaterLogs,
  getTodayTotal: getTodayWaterTotal,
  delete: deleteWaterLog,
  update: async (id: string, data: Partial<{amount: number; drink_type: string}>) => {
    const database = await getDatabase();
    const updates: string[] = [];
    const values: (string | number)[] = [];
    
    if (data.amount !== undefined) { updates.push('amount = ?'); values.push(data.amount); }
    if (data.drink_type !== undefined) { updates.push('drink_type = ?'); values.push(data.drink_type); }
    updates.push('synced = ?'); values.push(0);
    values.push(id);
    
    await database.runAsync(`UPDATE water_logs SET ${updates.join(', ')} WHERE id = ?`, values);
  },
};

export const MoodLogService = {
  create: (userId: string, data: Omit<CreateMoodLogInput, 'user_id'>) => 
    createMoodLog({ ...data, user_id: userId }),
  getAll: getMoodLogs,
  getToday: getTodayMoodLog,
  delete: deleteMoodLog,
};

export const StepsLogService = {
  upsertToday: (userId: string, data: Omit<CreateStepsLogInput, 'user_id'>) => 
    upsertStepsLog({ ...data, user_id: userId }),
  getAll: getStepsLogs,
  getToday: getTodayStepsLog,
  getByDate: async (userId: string, date: string) => {
    const database = await getDatabase();
    return database.getFirstAsync<LocalStepsLog>(
      `SELECT * FROM steps_logs WHERE user_id = ? AND log_date = ?`,
      [userId, date]
    );
  },
};

export const FinancialLogService = {
  create: (userId: string, data: Omit<CreateFinancialLogInput, 'user_id'>) => 
    createFinancialLog({ ...data, user_id: userId }),
  getAll: getFinancialLogs,
  getSummary: getFinancialSummary,
  getTodaySummary: getTodayFinancialSummary,
  delete: deleteFinancialLog,
};

// Re-export types
export type SleepLog = LocalSleepLog;
export type WaterLog = LocalWaterLog;
export type MoodLog = LocalMoodLog;
export type StepsLog = LocalStepsLog;
export type FinancialLog = LocalFinancialLog;
