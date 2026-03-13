/**
 * Local Habit Service for LifeLog360
 * Handles habit CRUD operations with offline-first approach
 */

import { getDatabase, generateId, nowISO } from '../database/sqlite';
import type { LocalHabit, LocalHabitLog, LocalHabitAchievement } from '../database/types';

// ============================================================================
// HABITS CRUD
// ============================================================================

export interface CreateHabitInput {
  user_id: string;
  title: string;
  description?: string | null;
  color?: string | null;
  icon?: string | null;
  category?: string | null;
  frequency_type: string;
  frequency_data?: Record<string, unknown>;
  reminder_time?: string | null;
  show_streaks?: boolean;
  is_archived?: boolean;
}

export interface UpdateHabitInput {
  title?: string;
  description?: string | null;
  color?: string | null;
  icon?: string | null;
  category?: string | null;
  frequency_type?: string;
  frequency_data?: Record<string, unknown>;
  reminder_time?: string | null;
  show_streaks?: boolean;
  is_archived?: boolean;
}

/**
 * Create a new habit locally
 */
export async function createHabit(input: CreateHabitInput): Promise<LocalHabit> {
  const database = await getDatabase();
  const id = generateId();
  const now = nowISO();

  const habit: LocalHabit = {
    id,
    user_id: input.user_id,
    title: input.title,
    description: input.description ?? null,
    color: input.color ?? '#3B82F6',
    icon: input.icon ?? '📌',
    category: input.category ?? null,
    frequency_type: input.frequency_type,
    frequency_data: JSON.stringify(input.frequency_data ?? {}),
    reminder_time: input.reminder_time ?? null,
    show_streaks: input.show_streaks !== false ? 1 : 0,
    is_archived: input.is_archived ? 1 : 0,
    created_at: now,
    synced: 0,
  };

  await database.runAsync(
    `INSERT INTO habits (
      id, user_id, title, description, color, icon, category,
      frequency_type, frequency_data, reminder_time, show_streaks,
      is_archived, created_at, synced
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      habit.id,
      habit.user_id,
      habit.title,
      habit.description,
      habit.color,
      habit.icon,
      habit.category,
      habit.frequency_type,
      habit.frequency_data,
      habit.reminder_time,
      habit.show_streaks,
      habit.is_archived,
      habit.created_at,
      habit.synced,
    ]
  );

  console.log('[LocalHabitService] Created habit:', habit.title);
  return habit;
}

/**
 * Get all habits for a user
 */
export async function getHabits(
  userId: string,
  includeArchived: boolean = false
): Promise<LocalHabit[]> {
  const database = await getDatabase();

  const query = includeArchived
    ? `SELECT * FROM habits WHERE user_id = ? ORDER BY created_at DESC`
    : `SELECT * FROM habits WHERE user_id = ? AND is_archived = 0 ORDER BY created_at DESC`;

  const habits = await database.getAllAsync<LocalHabit>(query, [userId]);
  return habits;
}

/**
 * Get a single habit by ID
 */
export async function getHabitById(habitId: string): Promise<LocalHabit | null> {
  const database = await getDatabase();
  const habit = await database.getFirstAsync<LocalHabit>(
    `SELECT * FROM habits WHERE id = ?`,
    [habitId]
  );
  return habit;
}

/**
 * Update a habit
 */
export async function updateHabit(
  habitId: string,
  input: UpdateHabitInput
): Promise<LocalHabit | null> {
  const database = await getDatabase();
  const now = nowISO();

  const updates: string[] = [];
  const values: (string | number | null)[] = [];

  if (input.title !== undefined) {
    updates.push('title = ?');
    values.push(input.title);
  }
  if (input.description !== undefined) {
    updates.push('description = ?');
    values.push(input.description);
  }
  if (input.color !== undefined) {
    updates.push('color = ?');
    values.push(input.color);
  }
  if (input.icon !== undefined) {
    updates.push('icon = ?');
    values.push(input.icon);
  }
  if (input.category !== undefined) {
    updates.push('category = ?');
    values.push(input.category);
  }
  if (input.frequency_type !== undefined) {
    updates.push('frequency_type = ?');
    values.push(input.frequency_type);
  }
  if (input.frequency_data !== undefined) {
    updates.push('frequency_data = ?');
    values.push(JSON.stringify(input.frequency_data));
  }
  if (input.reminder_time !== undefined) {
    updates.push('reminder_time = ?');
    values.push(input.reminder_time);
  }
  if (input.show_streaks !== undefined) {
    updates.push('show_streaks = ?');
    values.push(input.show_streaks ? 1 : 0);
  }
  if (input.is_archived !== undefined) {
    updates.push('is_archived = ?');
    values.push(input.is_archived ? 1 : 0);
  }

  if (updates.length === 0) {
    return getHabitById(habitId);
  }

  updates.push('updated_at = ?');
  values.push(now);
  updates.push('synced = ?');
  values.push(0); // Mark as needing sync

  values.push(habitId);

  await database.runAsync(
    `UPDATE habits SET ${updates.join(', ')} WHERE id = ?`,
    values
  );

  console.log('[LocalHabitService] Updated habit:', habitId);
  return getHabitById(habitId);
}

/**
 * Delete a habit and its logs
 */
export async function deleteHabit(habitId: string): Promise<boolean> {
  const database = await getDatabase();

  // Delete achievements first (foreign key)
  await database.runAsync(
    `DELETE FROM habit_achievements WHERE habit_id = ?`,
    [habitId]
  );

  // Delete logs (foreign key)
  await database.runAsync(
    `DELETE FROM habit_logs WHERE habit_id = ?`,
    [habitId]
  );

  // Delete the habit
  await database.runAsync(
    `DELETE FROM habits WHERE id = ?`,
    [habitId]
  );

  console.log('[LocalHabitService] Deleted habit:', habitId);
  return true;
}

/**
 * Archive a habit
 */
export async function archiveHabit(habitId: string): Promise<LocalHabit | null> {
  return updateHabit(habitId, { is_archived: true });
}

/**
 * Unarchive a habit
 */
export async function unarchiveHabit(habitId: string): Promise<LocalHabit | null> {
  return updateHabit(habitId, { is_archived: false });
}

// ============================================================================
// HABIT LOGS CRUD
// ============================================================================

export interface CreateHabitLogInput {
  habit_id: string;
  completed_date: string; // YYYY-MM-DD
  note?: string | null;
}

/**
 * Create or update a habit log (toggle completion)
 */
export async function toggleHabitLog(
  habitId: string,
  completedDate: string,
  note?: string | null
): Promise<LocalHabitLog | null> {
  const database = await getDatabase();

  // Check if log exists
  const existing = await database.getFirstAsync<LocalHabitLog>(
    `SELECT * FROM habit_logs WHERE habit_id = ? AND completed_date = ?`,
    [habitId, completedDate]
  );

  if (existing) {
    // Delete the log (uncomplete)
    await database.runAsync(
      `DELETE FROM habit_logs WHERE id = ?`,
      [existing.id]
    );
    console.log('[LocalHabitService] Uncompleted habit log:', habitId, completedDate);
    return null;
  } else {
    // Create new log (complete)
    const id = generateId();
    const now = nowISO();

    const log: LocalHabitLog = {
      id,
      habit_id: habitId,
      completed_date: completedDate,
      note: note ?? null,
      created_at: now,
      synced: 0,
    };

    await database.runAsync(
      `INSERT INTO habit_logs (id, habit_id, completed_date, note, created_at, synced)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [log.id, log.habit_id, log.completed_date, log.note, log.created_at, log.synced]
    );

    console.log('[LocalHabitService] Completed habit log:', habitId, completedDate);
    return log;
  }
}

/**
 * Get habit logs for a specific habit
 */
export async function getHabitLogs(
  habitId: string,
  startDate?: string,
  endDate?: string
): Promise<LocalHabitLog[]> {
  const database = await getDatabase();

  let query = `SELECT * FROM habit_logs WHERE habit_id = ?`;
  const params: string[] = [habitId];

  if (startDate) {
    query += ` AND completed_date >= ?`;
    params.push(startDate);
  }
  if (endDate) {
    query += ` AND completed_date <= ?`;
    params.push(endDate);
  }

  query += ` ORDER BY completed_date DESC`;

  return database.getAllAsync<LocalHabitLog>(query, params);
}

/**
 * Get all habit logs for a user on a specific date
 */
export async function getHabitLogsByDate(
  userId: string,
  date: string
): Promise<LocalHabitLog[]> {
  const database = await getDatabase();

  const logs = await database.getAllAsync<LocalHabitLog>(
    `SELECT hl.* FROM habit_logs hl
     JOIN habits h ON hl.habit_id = h.id
     WHERE h.user_id = ? AND hl.completed_date = ?`,
    [userId, date]
  );

  return logs;
}

/**
 * Check if habit is completed on a specific date
 */
export async function isHabitCompleted(
  habitId: string,
  date: string
): Promise<boolean> {
  const database = await getDatabase();

  const log = await database.getFirstAsync(
    `SELECT id FROM habit_logs WHERE habit_id = ? AND completed_date = ?`,
    [habitId, date]
  );

  return log !== null;
}

/**
 * Get habit completion stats
 */
export async function getHabitStats(habitId: string): Promise<{
  totalCompletions: number;
  currentStreak: number;
  longestStreak: number;
  completionRate: number;
}> {
  const database = await getDatabase();

  // Get total completions
  const totalResult = await database.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM habit_logs WHERE habit_id = ?`,
    [habitId]
  );
  const totalCompletions = totalResult?.count ?? 0;

  // Get all completion dates for streak calculation
  const logs = await database.getAllAsync<{ completed_date: string }>(
    `SELECT completed_date FROM habit_logs WHERE habit_id = ? ORDER BY completed_date DESC`,
    [habitId]
  );

  if (logs.length === 0) {
    return { totalCompletions: 0, currentStreak: 0, longestStreak: 0, completionRate: 0 };
  }

  // Calculate current streak
  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;
  const today = new Date().toISOString().split('T')[0];
  let expectedDate = today;

  for (const log of logs) {
    if (log.completed_date === expectedDate) {
      tempStreak++;
      if (currentStreak === 0) currentStreak = tempStreak;
      // Move to previous day
      const date = new Date(expectedDate);
      date.setDate(date.getDate() - 1);
      expectedDate = date.toISOString().split('T')[0];
    } else if (tempStreak === 0) {
      // First log isn't today, start from the first log date
      const date = new Date(log.completed_date);
      date.setDate(date.getDate() - 1);
      expectedDate = date.toISOString().split('T')[0];
      tempStreak = 1;
    } else {
      // Streak broken
      longestStreak = Math.max(longestStreak, tempStreak);
      tempStreak = 1;
      const date = new Date(log.completed_date);
      date.setDate(date.getDate() - 1);
      expectedDate = date.toISOString().split('T')[0];
    }
  }

  longestStreak = Math.max(longestStreak, tempStreak);

  // Get habit creation date for completion rate
  const habit = await database.getFirstAsync<{ created_at: string }>(
    `SELECT created_at FROM habits WHERE id = ?`,
    [habitId]
  );

  let completionRate = 0;
  if (habit) {
    const createdDate = new Date(habit.created_at);
    const todayDate = new Date();
    const daysSinceCreation = Math.ceil(
      (todayDate.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    completionRate = daysSinceCreation > 0 ? (totalCompletions / daysSinceCreation) * 100 : 0;
  }

  return {
    totalCompletions,
    currentStreak,
    longestStreak,
    completionRate: Math.min(100, Math.round(completionRate)),
  };
}

// ============================================================================
// HABIT ACHIEVEMENTS
// ============================================================================

export type AchievementType =
  | 'streak_7'
  | 'streak_30'
  | 'streak_100'
  | 'first_completion'
  | 'perfect_week'
  | 'perfect_month';

/**
 * Award an achievement to a habit
 */
export async function awardAchievement(
  habitId: string,
  type: AchievementType
): Promise<LocalHabitAchievement | null> {
  const database = await getDatabase();

  // Check if already awarded
  const existing = await database.getFirstAsync(
    `SELECT id FROM habit_achievements WHERE habit_id = ? AND type = ?`,
    [habitId, type]
  );

  if (existing) {
    return null; // Already awarded
  }

  const id = generateId();
  const now = nowISO();

  const achievement: LocalHabitAchievement = {
    id,
    habit_id: habitId,
    type,
    achieved_at: now,
    created_at: now,
    synced: 0,
  };

  await database.runAsync(
    `INSERT INTO habit_achievements (id, habit_id, type, achieved_at, created_at, synced)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [achievement.id, achievement.habit_id, achievement.type, achievement.achieved_at, achievement.created_at, achievement.synced]
  );

  console.log('[LocalHabitService] Awarded achievement:', type, 'to habit:', habitId);
  return achievement;
}

/**
 * Get achievements for a habit
 */
export async function getHabitAchievements(habitId: string): Promise<LocalHabitAchievement[]> {
  const database = await getDatabase();
  return database.getAllAsync<LocalHabitAchievement>(
    `SELECT * FROM habit_achievements WHERE habit_id = ? ORDER BY achieved_at DESC`,
    [habitId]
  );
}

/**
 * Check and award achievements based on stats
 */
export async function checkAndAwardAchievements(habitId: string): Promise<LocalHabitAchievement[]> {
  const stats = await getHabitStats(habitId);
  const awarded: LocalHabitAchievement[] = [];

  // First completion
  if (stats.totalCompletions >= 1) {
    const achievement = await awardAchievement(habitId, 'first_completion');
    if (achievement) awarded.push(achievement);
  }

  // Streak achievements
  if (stats.currentStreak >= 7) {
    const achievement = await awardAchievement(habitId, 'streak_7');
    if (achievement) awarded.push(achievement);
  }
  if (stats.currentStreak >= 30) {
    const achievement = await awardAchievement(habitId, 'streak_30');
    if (achievement) awarded.push(achievement);
  }
  if (stats.currentStreak >= 100) {
    const achievement = await awardAchievement(habitId, 'streak_100');
    if (achievement) awarded.push(achievement);
  }

  return awarded;
}
