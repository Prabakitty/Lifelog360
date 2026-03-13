/**
 * Offline Sync Hook for LifeLog360
 * Auto-syncs data when internet connection is restored
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { initializeDatabase } from '../database/sqlite';
import type { NetworkStatus, SyncResult, SyncStatus } from '../database/types';
import {
    addNetworkListener,
    getNetworkStatus,
    initNetworkMonitoring,
    isOnline,
} from '../services/networkService';
import { getCurrentUser } from '../services/supabase';
import {
    getSyncStatus,
    pullFromSupabase,
    retrySyncQueue,
    syncAllTables,
} from '../services/syncService';

interface UseOfflineSyncOptions {
  /** Sync interval in milliseconds when online (default: 5 minutes) */
  syncInterval?: number;
  /** Whether to sync on app foreground (default: true) */
  syncOnForeground?: boolean;
  /** Whether to pull data from cloud on first load (default: true) */
  pullOnFirstLoad?: boolean;
}

interface UseOfflineSyncReturn {
  /** Current network status */
  networkStatus: NetworkStatus;
  /** Whether currently syncing */
  isSyncing: boolean;
  /** Current sync status */
  syncStatus: SyncStatus;
  /** Last sync results */
  lastSyncResults: SyncResult[] | null;
  /** Number of unsynced records */
  unsyncedCount: number;
  /** Manually trigger a sync */
  triggerSync: () => Promise<void>;
  /** Pull latest data from cloud */
  pullFromCloud: () => Promise<void>;
  /** Whether the system is initialized */
  isInitialized: boolean;
}

/**
 * Hook for managing offline-first data synchronization
 */
export function useOfflineSync(
  options: UseOfflineSyncOptions = {}
): UseOfflineSyncReturn {
  const {
    syncInterval = 5 * 60 * 1000, // 5 minutes
    syncOnForeground = true,
    pullOnFirstLoad = true,
  } = options;

  const [networkStatus, setNetworkStatus] = useState<NetworkStatus>(getNetworkStatus());
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncResults, setLastSyncResults] = useState<SyncResult[] | null>(null);
  const [unsyncedCount, setUnsyncedCount] = useState(0);
  const [isInitialized, setIsInitialized] = useState(false);

  const syncIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isSyncingRef = useRef(false);
  const hasInitializedRef = useRef(false);
  const wasOnlineRef = useRef(
    getNetworkStatus().isConnected && getNetworkStatus().isInternetReachable !== false
  );

  /**
   * Perform sync operation
   */
  const performSync = useCallback(async () => {
    // Prevent concurrent syncs
    if (isSyncingRef.current) {
      console.log('[useOfflineSync] Sync already in progress, skipping');
      return;
    }

    // Check if online
    if (!isOnline()) {
      console.log('[useOfflineSync] Offline, skipping sync');
      return;
    }

    const currentUser = await getCurrentUser();
    if (!currentUser) {
      console.log('[useOfflineSync] No Supabase session yet, keeping data local until cloud login');
      setSyncStatus('idle');
      return;
    }

    isSyncingRef.current = true;
    setIsSyncing(true);
    setSyncStatus('syncing');

    try {
      console.log('[useOfflineSync] Starting sync...');

      // First, sync local changes to cloud
      const results = await syncAllTables();

      // Then, retry any failed items in the queue
      await retrySyncQueue();

      // Finally, pull latest cloud state to reconcile local cache (including deletes).
      await pullFromSupabase(currentUser.id);

      // Update state
      setLastSyncResults(results);
      setSyncStatus('success');

      // Update unsynced count
      const status = await getSyncStatus();
      setUnsyncedCount(status.totalUnsynced);

      console.log('[useOfflineSync] Sync complete:', {
        synced: results.reduce((sum, r) => sum + r.synced, 0),
        failed: results.reduce((sum, r) => sum + r.failed, 0),
      });
    } catch (error) {
      console.error('[useOfflineSync] Sync error:', error);
      setSyncStatus('error');
    } finally {
      isSyncingRef.current = false;
      setIsSyncing(false);
    }
  }, []);

  /**
   * Pull data from cloud
   */
  const pullFromCloud = useCallback(async () => {
    if (!isOnline()) {
      console.log('[useOfflineSync] Offline, cannot pull from cloud');
      return;
    }

    const user = await getCurrentUser();
    if (!user) {
      console.log('[useOfflineSync] No user logged in, skipping pull');
      return;
    }

    try {
      console.log('[useOfflineSync] Pulling data from cloud...');
      await pullFromSupabase(user.id);
      console.log('[useOfflineSync] Pull complete');
    } catch (error) {
      console.error('[useOfflineSync] Pull error:', error);
    }
  }, []);

  /**
   * Initialize the offline sync system
   */
  useEffect(() => {
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;

    const initialize = async () => {
      try {
        // Initialize local database
        await initializeDatabase();

        // Initialize network monitoring
        initNetworkMonitoring();

        // Get initial unsynced count
        const status = await getSyncStatus();
        setUnsyncedCount(status.totalUnsynced);

        // Pull from cloud on first load if user is logged in
        if (pullOnFirstLoad && isOnline()) {
          const user = await getCurrentUser();
          if (user) {
            await pullFromSupabase(user.id);
          }
        }

        // Flush pending local changes immediately on startup when online.
        if (isOnline()) {
          await performSync();
        }

        setIsInitialized(true);
        console.log('[useOfflineSync] Initialized');
      } catch (error) {
        console.error('[useOfflineSync] Initialization error:', error);
        setIsInitialized(true); // Still mark as initialized to allow offline usage
      }
    };

    initialize();
  }, [pullOnFirstLoad]);

  /**
   * Listen to network status changes
   */
  useEffect(() => {
    const unsubscribe = addNetworkListener((status) => {
      const nowOnline = status.isConnected && status.isInternetReachable !== false;
      const wasOnline = wasOnlineRef.current;

      setNetworkStatus(status);
      wasOnlineRef.current = nowOnline;

      // Auto-sync when coming back online
      if (!wasOnline && nowOnline) {
        console.log('[useOfflineSync] Back online, triggering sync');
        void performSync();
      }
    });

    return unsubscribe;
  }, [performSync]);

  /**
   * Set up periodic sync interval
   */
  useEffect(() => {
    if (!isInitialized) return;

    // Clear existing interval
    if (syncIntervalRef.current) {
      clearInterval(syncIntervalRef.current);
    }

    // Set up new interval
    syncIntervalRef.current = setInterval(() => {
      if (isOnline()) {
        performSync();
      }
    }, syncInterval);

    return () => {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
      }
    };
  }, [isInitialized, syncInterval, performSync]);

  /**
   * Sync when app comes to foreground
   */
  useEffect(() => {
    if (!syncOnForeground || !isInitialized) return;

    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active' && isOnline()) {
        console.log('[useOfflineSync] App active, triggering sync');
        performSync();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, [syncOnForeground, isInitialized, performSync]);

  /**
   * Update unsynced count periodically
   */
  useEffect(() => {
    if (!isInitialized) return;

    const updateCount = async () => {
      try {
        const status = await getSyncStatus();
        setUnsyncedCount(status.totalUnsynced);
      } catch (error) {
        // Ignore errors
      }
    };

    // Update every 30 seconds
    const interval = setInterval(updateCount, 30000);

    return () => clearInterval(interval);
  }, [isInitialized]);

  return {
    networkStatus,
    isSyncing,
    syncStatus,
    lastSyncResults,
    unsyncedCount,
    triggerSync: performSync,
    pullFromCloud,
    isInitialized,
  };
}

/**
 * Hook to check if device is online
 */
export function useIsOnline(): boolean {
  const [online, setOnline] = useState(isOnline());

  useEffect(() => {
    const unsubscribe = addNetworkListener((status) => {
      setOnline(status.isConnected && status.isInternetReachable !== false);
    });

    return unsubscribe;
  }, []);

  return online;
}
