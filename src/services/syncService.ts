/**
 * Sync Engine for LifeLog360
 * Handles syncing offline data to Supabase when internet is available
 */

import {
    addToSyncQueue,
    getDatabase,
    getUnsyncedRecords,
    markAsSynced,
    removeFromSyncQueue,
} from '../database/sqlite';
import type { SyncResult } from '../database/types';
import { supabase } from './supabase';

// Batch size for syncing
const BATCH_SIZE = 50;

// Table names for sync
const SYNC_TABLES = [
  'habits',
  'habit_logs',
  'habit_achievements',
  'daily_notes',
  'sleep_logs',
  'water_logs',
  'financial_logs',
  'mood_logs',
  'steps_logs',
] as const;

type SyncTableName = (typeof SYNC_TABLES)[number];

/**
 * Convert local SQLite record to Supabase format
 */
function convertToSupabaseFormat(
  tableName: SyncTableName,
  record: Record<string, unknown>
): Record<string, unknown> {
  // Remove synced column and convert types
  const { synced, updated_at, ...data } = record;

  // Convert SQLite integers to booleans for Supabase
  if (tableName === 'habits') {
    return {
      ...data,
      show_streaks: data.show_streaks === 1,
      is_archived: data.is_archived === 1,
      frequency_data:
        typeof data.frequency_data === 'string'
          ? JSON.parse(data.frequency_data as string)
          : data.frequency_data,
    };
  }

  if (tableName === 'daily_notes') {
    return {
      ...data,
      is_premium: data.is_premium === 1,
      pinned: data.pinned === 1,
      is_locked: data.is_locked === 1,
      images:
        typeof data.images === 'string'
          ? JSON.parse(data.images as string)
          : data.images,
      tags:
        typeof data.tags === 'string'
          ? JSON.parse(data.tags as string)
          : data.tags,
    };
  }

  return data;
}

/**
 * Sync a single table's unsynced records to Supabase
 */
async function syncTable(tableName: SyncTableName): Promise<SyncResult> {
  const result: SyncResult = {
    tableName,
    synced: 0,
    failed: 0,
    errors: [],
  };

  try {
    // Get unsynced records from local SQLite
    const unsyncedRecords = await getUnsyncedRecords<Record<string, unknown>>(
      tableName,
      BATCH_SIZE
    );

    if (unsyncedRecords.length === 0) {
      return result;
    }

    console.log(`[Sync] Found ${unsyncedRecords.length} unsynced ${tableName} records`);

    // Process records in batches
    const successIds: string[] = [];

    for (const record of unsyncedRecords) {
      try {
        const supabaseData = convertToSupabaseFormat(tableName, record);
        const recordId = record.id as string;

        // Upsert to Supabase (insert or update based on id)
        const { error } = await supabase
          .from(tableName)
          .upsert(supabaseData, { onConflict: 'id' });

        if (error) {
          throw error;
        }

        successIds.push(recordId);
        result.synced++;

        // Remove from sync queue if it was there
        await removeFromSyncQueue(tableName, recordId);
      } catch (error) {
        result.failed++;
        const errorMessage = error instanceof Error ? error.message : String(error);
        result.errors.push(`Record ${record.id}: ${errorMessage}`);

        // Add to sync queue for retry later
        await addToSyncQueue(
          tableName,
          record.id as string,
          'insert',
          record as Record<string, unknown>,
          errorMessage
        );
      }
    }

    // Mark successfully synced records
    if (successIds.length > 0) {
      await markAsSynced(tableName, successIds);
    }

    console.log(
      `[Sync] ${tableName}: ${result.synced} synced, ${result.failed} failed`
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    result.errors.push(`Table sync error: ${errorMessage}`);
    console.error(`[Sync] Error syncing ${tableName}:`, error);
  }

  return result;
}

/**
 * Sync all tables with unsynced records
 */
export async function syncAllTables(): Promise<SyncResult[]> {
  console.log('[Sync] Starting full sync...');
  const results: SyncResult[] = [];

  for (const tableName of SYNC_TABLES) {
    const result = await syncTable(tableName);
    results.push(result);
  }

  const totalSynced = results.reduce((sum, r) => sum + r.synced, 0);
  const totalFailed = results.reduce((sum, r) => sum + r.failed, 0);

  console.log(`[Sync] Complete: ${totalSynced} synced, ${totalFailed} failed`);

  return results;
}

/**
 * Sync a specific table
 */
export async function syncSingleTable(tableName: SyncTableName): Promise<SyncResult> {
  return syncTable(tableName);
}

/**
 * Retry failed sync items from the queue
 */
export async function retrySyncQueue(): Promise<SyncResult[]> {
  const database = await getDatabase();
  const results: SyncResult[] = [];

  const queueItems = await database.getAllAsync<{
    table_name: string;
    record_id: string;
    operation: string;
    payload: string;
    retry_count: number;
  }>(`SELECT * FROM sync_queue WHERE retry_count < 5 ORDER BY created_at ASC LIMIT 50`);

  if (queueItems.length === 0) {
    return results;
  }

  console.log(`[Sync] Retrying ${queueItems.length} queued items...`);

  for (const item of queueItems) {
    const tableName = item.table_name as SyncTableName;
    const payload = JSON.parse(item.payload);

    try {
      const supabaseData = convertToSupabaseFormat(tableName, payload);

      if (item.operation === 'delete') {
        const { error } = await supabase.from(tableName).delete().eq('id', item.record_id);
        if (error) {
          throw error;
        }
      } else {
        const { error } = await supabase
          .from(tableName)
          .upsert(supabaseData, { onConflict: 'id' });
        if (error) {
          throw error;
        }
      }

      // Success - remove from queue and mark as synced
      await removeFromSyncQueue(tableName, item.record_id);
      await markAsSynced(tableName, [item.record_id]);

      console.log(`[Sync] Retry success: ${tableName}/${item.record_id}`);
    } catch (error) {
      // Update retry count
      await database.runAsync(
        `UPDATE sync_queue SET retry_count = retry_count + 1, last_error = ? WHERE table_name = ? AND record_id = ?`,
        [error instanceof Error ? error.message : String(error), tableName, item.record_id]
      );

      console.log(`[Sync] Retry failed: ${tableName}/${item.record_id}`);
    }
  }

  return results;
}

/**
 * Pull data from Supabase to local SQLite (initial sync or refresh)
 */
export async function pullFromSupabase(userId: string): Promise<void> {
  console.log('[Sync] Pulling data from Supabase...');
  const database = await getDatabase();

  for (const tableName of SYNC_TABLES) {
    try {
      // Fetch all user's records from Supabase
      const userIdColumn = tableName === 'habit_logs' || tableName === 'habit_achievements'
        ? null // These tables don't have user_id directly
        : 'user_id';

      let query = supabase.from(tableName).select('*');
      
      if (userIdColumn) {
        query = query.eq('user_id', userId);
      } else if (tableName === 'habit_logs' || tableName === 'habit_achievements') {
        // For habit_logs and habit_achievements, we need to join through habits
        // Get habit ids first
        const { data: habits } = await supabase
          .from('habits')
          .select('id')
          .eq('user_id', userId);
        
        if (habits && habits.length > 0) {
          const habitIds = habits.map(h => h.id);
          query = query.in('habit_id', habitIds);
        } else {
          continue; // No habits, skip
        }
      }

      const { data, error } = await query;

      if (error) {
        console.error(`[Sync] Error pulling ${tableName}:`, error);
        continue;
      }

      const remoteRows = data ?? [];

      // Reconcile cloud deletions for user-scoped tables.
      if (userIdColumn) {
        if (remoteRows.length === 0) {
          await database.runAsync(
            `DELETE FROM ${tableName} WHERE user_id = ? AND synced = 1`,
            [userId]
          );
          console.log(`[Sync] Reconciled ${tableName}: cloud empty, removed synced local rows`);
        } else {
          const remoteIds = remoteRows
            .map((row) => row.id)
            .filter((id): id is string => typeof id === 'string');

          if (remoteIds.length > 0) {
            const placeholders = remoteIds.map(() => '?').join(', ');
            await database.runAsync(
              `DELETE FROM ${tableName}
               WHERE user_id = ? AND synced = 1 AND id NOT IN (${placeholders})`,
              [userId, ...remoteIds]
            );
          }
        }
      }

      if (remoteRows.length === 0) {
        continue;
      }

      console.log(`[Sync] Pulled ${remoteRows.length} ${tableName} records`);

      // Insert or update local records
      for (const record of remoteRows) {
        const localData = convertFromSupabaseFormat(tableName, record);
        
        // Check if record exists locally
        const existing = await database.getFirstAsync(
          `SELECT id FROM ${tableName} WHERE id = ?`,
          [record.id]
        );

        if (existing) {
          // Update existing record (only if cloud is newer)
          const columns = Object.keys(localData).filter(k => k !== 'id');
          const setClause = columns.map(c => `${c} = ?`).join(', ');
          const values = columns.map(c => localData[c]) as (string | number | null)[];
          
          await database.runAsync(
            `UPDATE ${tableName} SET ${setClause}, synced = 1 WHERE id = ?`,
            [...values, record.id as string]
          );
        } else {
          // Insert new record
          const columns = Object.keys(localData);
          const placeholders = columns.map(() => '?').join(', ');
          const values = columns.map(c => localData[c]) as (string | number | null)[];
          
          await database.runAsync(
            `INSERT INTO ${tableName} (${columns.join(', ')}, synced) VALUES (${placeholders}, 1)`,
            values
          );
        }
      }
    } catch (error) {
      console.error(`[Sync] Error processing ${tableName}:`, error);
    }
  }

  console.log('[Sync] Pull complete');
}

/**
 * Convert Supabase format to local SQLite format
 */
function convertFromSupabaseFormat(
  tableName: SyncTableName,
  record: Record<string, unknown>
): Record<string, unknown> {
  const data = { ...record };

  // Convert booleans to integers for SQLite
  if (tableName === 'habits') {
    data.show_streaks = data.show_streaks ? 1 : 0;
    data.is_archived = data.is_archived ? 1 : 0;
    data.frequency_data =
      typeof data.frequency_data === 'object'
        ? JSON.stringify(data.frequency_data)
        : data.frequency_data;
  }

  if (tableName === 'daily_notes') {
    data.is_premium = data.is_premium ? 1 : 0;
    data.pinned = data.pinned ? 1 : 0;
    data.is_locked = data.is_locked ? 1 : 0;
    data.images =
      Array.isArray(data.images)
        ? JSON.stringify(data.images)
        : data.images || '[]';
    data.tags =
      Array.isArray(data.tags)
        ? JSON.stringify(data.tags)
        : data.tags || '[]';
  }

  return data;
}

/**
 * Get sync status summary
 */
export async function getSyncStatus(): Promise<{
  totalUnsynced: number;
  byTable: Record<string, number>;
  queuedRetries: number;
}> {
  const database = await getDatabase();
  const byTable: Record<string, number> = {};
  let totalUnsynced = 0;

  for (const tableName of SYNC_TABLES) {
    const result = await database.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM ${tableName} WHERE synced = 0`
    );
    const count = result?.count ?? 0;
    byTable[tableName] = count;
    totalUnsynced += count;
  }

  const queueResult = await database.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM sync_queue`
  );

  return {
    totalUnsynced,
    byTable,
    queuedRetries: queueResult?.count ?? 0,
  };
}
