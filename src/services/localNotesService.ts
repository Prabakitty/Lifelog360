/**
 * Local Daily Notes Service for LifeLog360
 * Handles daily notes/journal with offline-first approach
 */

import { generateId, getDatabase, nowISO } from '../database/sqlite';
import type { LocalDailyNote } from '../database/types';

export interface CreateDailyNoteInput {
  user_id: string;
  title: string;
  content: string;
  timestamp?: number;
  images?: string[];
  mood_emoji?: string | null;
  tags?: string[];
  is_premium?: boolean;
  pinned?: boolean;
  is_locked?: boolean;
}

export interface UpdateDailyNoteInput {
  title?: string;
  content?: string;
  images?: string[];
  mood_emoji?: string | null;
  tags?: string[];
  is_premium?: boolean;
  pinned?: boolean;
  is_locked?: boolean;
}

/**
 * Create a daily note
 */
export async function createDailyNote(input: CreateDailyNoteInput): Promise<LocalDailyNote> {
  const database = await getDatabase();
  const id = generateId();
  const now = nowISO();

  const note: LocalDailyNote = {
    id,
    user_id: input.user_id,
    title: input.title,
    content: input.content,
    timestamp: input.timestamp ?? Date.now(),
    created_at: now,
    images: JSON.stringify(input.images ?? []),
    mood_emoji: input.mood_emoji ?? null,
    tags: JSON.stringify(input.tags ?? []),
    is_premium: input.is_premium ? 1 : 0,
    pinned: input.pinned ? 1 : 0,
    is_locked: input.is_locked ? 1 : 0,
    synced: 0,
  };

  await database.runAsync(
    `INSERT INTO daily_notes (
      id, user_id, title, content, timestamp, created_at,
      images, mood_emoji, tags, is_premium, pinned, is_locked, synced
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      note.id,
      note.user_id,
      note.title,
      note.content,
      note.timestamp,
      note.created_at,
      note.images,
      note.mood_emoji,
      note.tags,
      note.is_premium,
      note.pinned,
      note.is_locked,
      note.synced,
    ]
  );

  console.log('[LocalNotesService] Created note:', note.title);
  return note;
}

/**
 * Get all notes for a user
 */
export async function getDailyNotes(
  userId: string,
  limit: number = 50
): Promise<LocalDailyNote[]> {
  const database = await getDatabase();
  return database.getAllAsync<LocalDailyNote>(
    `SELECT * FROM daily_notes WHERE user_id = ? ORDER BY pinned DESC, timestamp DESC LIMIT ?`,
    [userId, limit]
  );
}

/**
 * Get a single note by ID
 */
export async function getDailyNoteById(noteId: string): Promise<LocalDailyNote | null> {
  const database = await getDatabase();
  return database.getFirstAsync<LocalDailyNote>(
    `SELECT * FROM daily_notes WHERE id = ?`,
    [noteId]
  );
}

/**
 * Update a daily note
 */
export async function updateDailyNote(
  noteId: string,
  input: UpdateDailyNoteInput
): Promise<LocalDailyNote | null> {
  const database = await getDatabase();
  const now = nowISO();

  const updates: string[] = [];
  const values: (string | number | null)[] = [];

  if (input.title !== undefined) {
    updates.push('title = ?');
    values.push(input.title);
  }
  if (input.content !== undefined) {
    updates.push('content = ?');
    values.push(input.content);
  }
  if (input.images !== undefined) {
    updates.push('images = ?');
    values.push(JSON.stringify(input.images));
  }
  if (input.mood_emoji !== undefined) {
    updates.push('mood_emoji = ?');
    values.push(input.mood_emoji);
  }
  if (input.tags !== undefined) {
    updates.push('tags = ?');
    values.push(JSON.stringify(input.tags));
  }
  if (input.is_premium !== undefined) {
    updates.push('is_premium = ?');
    values.push(input.is_premium ? 1 : 0);
  }
  if (input.pinned !== undefined) {
    updates.push('pinned = ?');
    values.push(input.pinned ? 1 : 0);
  }
  if (input.is_locked !== undefined) {
    updates.push('is_locked = ?');
    values.push(input.is_locked ? 1 : 0);
  }

  if (updates.length === 0) {
    return getDailyNoteById(noteId);
  }

  updates.push('updated_at = ?');
  values.push(now);
  updates.push('synced = ?');
  values.push(0); // Mark as needing sync

  values.push(noteId);

  await database.runAsync(
    `UPDATE daily_notes SET ${updates.join(', ')} WHERE id = ?`,
    values
  );

  console.log('[LocalNotesService] Updated note:', noteId);
  return getDailyNoteById(noteId);
}

/**
 * Delete a daily note
 */
export async function deleteDailyNote(noteId: string): Promise<boolean> {
  const database = await getDatabase();
  await database.runAsync(`DELETE FROM daily_notes WHERE id = ?`, [noteId]);
  console.log('[LocalNotesService] Deleted note:', noteId);
  return true;
}

/**
 * Toggle pin status
 */
export async function togglePinNote(noteId: string): Promise<LocalDailyNote | null> {
  const note = await getDailyNoteById(noteId);
  if (!note) return null;

  return updateDailyNote(noteId, { pinned: note.pinned === 0 });
}

/**
 * Toggle lock status
 */
export async function toggleLockNote(noteId: string): Promise<LocalDailyNote | null> {
  const note = await getDailyNoteById(noteId);
  if (!note) return null;

  return updateDailyNote(noteId, { is_locked: note.is_locked === 0 });
}

/**
 * Search notes
 */
export async function searchDailyNotes(
  userId: string,
  searchQuery: string
): Promise<LocalDailyNote[]> {
  const database = await getDatabase();
  const likeQuery = `%${searchQuery}%`;

  return database.getAllAsync<LocalDailyNote>(
    `SELECT * FROM daily_notes
     WHERE user_id = ? AND (title LIKE ? OR content LIKE ?)
     ORDER BY timestamp DESC
     LIMIT 50`,
    [userId, likeQuery, likeQuery]
  );
}

/**
 * Get notes by tag
 */
export async function getDailyNotesByTag(
  userId: string,
  tag: string
): Promise<LocalDailyNote[]> {
  const database = await getDatabase();
  const tagQuery = `%"${tag}"%`;

  return database.getAllAsync<LocalDailyNote>(
    `SELECT * FROM daily_notes
     WHERE user_id = ? AND tags LIKE ?
     ORDER BY timestamp DESC`,
    [userId, tagQuery]
  );
}

/**
 * Get notes for a specific date
 */
export async function getDailyNotesByDate(
  userId: string,
  date: string
): Promise<LocalDailyNote[]> {
  const database = await getDatabase();

  // Parse date to get timestamp range
  const dateObj = new Date(date);
  dateObj.setHours(0, 0, 0, 0);
  const startOfDay = dateObj.getTime();
  const endOfDay = startOfDay + 24 * 60 * 60 * 1000 - 1;

  return database.getAllAsync<LocalDailyNote>(
    `SELECT * FROM daily_notes
     WHERE user_id = ? AND timestamp >= ? AND timestamp <= ?
     ORDER BY timestamp DESC`,
    [userId, startOfDay, endOfDay]
  );
}

/**
 * Get note count by month (for calendar view)
 */
export async function getNotesCountByMonth(
  userId: string,
  year: number,
  month: number
): Promise<Record<string, number>> {
  const database = await getDatabase();

  // Get start and end of month
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59, 999);

  const notes = await database.getAllAsync<{ timestamp: number }>(
    `SELECT timestamp FROM daily_notes WHERE user_id = ? AND timestamp >= ? AND timestamp <= ?`,
    [userId, startDate.getTime(), endDate.getTime()]
  );

  const countByDate: Record<string, number> = {};

  for (const note of notes) {
    const date = new Date(note.timestamp).toISOString().split('T')[0];
    countByDate[date] = (countByDate[date] ?? 0) + 1;
  }

  return countByDate;
}

/**
 * Get all unique tags for a user
 */
export async function getAllTags(userId: string): Promise<string[]> {
  const database = await getDatabase();

  const notes = await database.getAllAsync<{ tags: string }>(
    `SELECT tags FROM daily_notes WHERE user_id = ?`,
    [userId]
  );

  const allTags = new Set<string>();

  for (const note of notes) {
    try {
      const tags = JSON.parse(note.tags);
      if (Array.isArray(tags)) {
        tags.forEach((tag: string) => allTags.add(tag));
      }
    } catch {
      // Ignore parse errors
    }
  }

  return Array.from(allTags).sort();
}

/**
 * Get recent notes count
 */
export async function getRecentNotesCount(userId: string, days: number = 7): Promise<number> {
  const database = await getDatabase();
  const since = Date.now() - days * 24 * 60 * 60 * 1000;

  const result = await database.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM daily_notes WHERE user_id = ? AND timestamp >= ?`,
    [userId, since]
  );

  return result?.count ?? 0;
}

// ============================================================================
// SERVICE OBJECT (for component imports)
// ============================================================================

export const NotesService = {
  create: (userId: string, data: Omit<CreateDailyNoteInput, 'user_id'>) => 
    createDailyNote({ ...data, user_id: userId }),
  getAll: getDailyNotes,
  getById: getDailyNoteById,
  update: updateDailyNote,
  delete: deleteDailyNote,
  search: searchDailyNotes,
  getByTag: getDailyNotesByTag,
  getByDate: getDailyNotesByDate,
  togglePin: togglePinNote,
  toggleLock: toggleLockNote,
  getAllTags: getAllTags,
  getCountByMonth: getNotesCountByMonth,
  getRecentCount: getRecentNotesCount,
};

// Re-export type
export type DailyNote = LocalDailyNote;
