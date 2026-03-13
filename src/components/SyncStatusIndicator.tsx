/**
 * Sync Status Indicator Component
 * Shows sync status and network connectivity
 */

import { AlertCircle, Check, Cloud, CloudOff, RefreshCw } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { useIsOnline, useOfflineSync } from '../hooks/useOfflineSync';

interface SyncStatusIndicatorProps {
  compact?: boolean;
  showUnsyncedCount?: boolean;
  onPress?: () => void;
}

export function SyncStatusIndicator({
  compact = false,
  showUnsyncedCount = true,
  onPress,
}: SyncStatusIndicatorProps) {
  const isOnline = useIsOnline();
  const { isSyncing, syncStatus, unsyncedCount, triggerSync } = useOfflineSync();

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else if (isOnline && !isSyncing) {
      triggerSync();
    }
  };

  const renderIcon = () => {
    if (isSyncing) {
      return (
        <Animated.View entering={FadeIn} style={styles.iconRotate}>
          <RefreshCw size={compact ? 14 : 16} color="#60A5FA" />
        </Animated.View>
      );
    }

    if (!isOnline) {
      return <CloudOff size={compact ? 14 : 16} color="#FBBF24" />;
    }

    if (syncStatus === 'error') {
      return <AlertCircle size={compact ? 14 : 16} color="#F87171" />;
    }

    if (unsyncedCount > 0) {
      return <Cloud size={compact ? 14 : 16} color="#60A5FA" />;
    }

    return <Check size={compact ? 14 : 16} color="#34D399" />;
  };

  const getStatusText = () => {
    if (isSyncing) return 'Syncing...';
    if (!isOnline) return 'Offline';
    if (syncStatus === 'error') return 'Sync Error';
    if (unsyncedCount > 0) return `${unsyncedCount} pending`;
    return 'Synced';
  };

  const getStatusColor = () => {
    if (isSyncing) return '#60A5FA';
    if (!isOnline) return '#FBBF24';
    if (syncStatus === 'error') return '#F87171';
    if (unsyncedCount > 0) return '#60A5FA';
    return '#34D399';
  };

  if (compact) {
    return (
      <Pressable onPress={handlePress} style={styles.compactContainer}>
        {renderIcon()}
        {showUnsyncedCount && unsyncedCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unsyncedCount > 99 ? '99+' : unsyncedCount}</Text>
          </View>
        )}
      </Pressable>
    );
  }

  return (
    <Pressable onPress={handlePress} style={styles.container}>
      <View style={styles.iconContainer}>
        {renderIcon()}
      </View>
      <Text style={[styles.statusText, { color: getStatusColor() }]}>
        {getStatusText()}
      </Text>
    </Pressable>
  );
}

/**
 * Sync Banner Component
 * Shows when offline or when there are pending syncs
 */
export function SyncBanner() {
  const isOnline = useIsOnline();
  const { unsyncedCount, isSyncing, triggerSync } = useOfflineSync();

  // Don't show if online and synced
  if (isOnline && unsyncedCount === 0 && !isSyncing) {
    return null;
  }

  const handleSync = () => {
    if (isOnline && !isSyncing) {
      triggerSync();
    }
  };

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(200)}
      style={[
        styles.banner,
        isOnline ? styles.bannerOnline : styles.bannerOffline,
      ]}
    >
      <View style={styles.bannerContent}>
        {isOnline ? (
          <Cloud size={16} color="#60A5FA" />
        ) : (
          <CloudOff size={16} color="#FBBF24" />
        )}
        <Text style={styles.bannerText}>
          {!isOnline
            ? 'You are offline. Changes will sync when connected.'
            : isSyncing
            ? 'Syncing your data...'
            : `${unsyncedCount} items waiting to sync`}
        </Text>
      </View>
      {isOnline && unsyncedCount > 0 && !isSyncing && (
        <Pressable onPress={handleSync} style={styles.syncButton}>
          <Text style={styles.syncButtonText}>Sync Now</Text>
        </Pressable>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  compactContainer: {
    position: 'relative',
    padding: 8,
  },
  iconContainer: {
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconRotate: {
    // Animation would be applied here
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: '#60A5FA',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#0C101A',
    fontSize: 10,
    fontWeight: '700',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  bannerOffline: {
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    borderBottomColor: 'rgba(251, 191, 36, 0.2)',
  },
  bannerOnline: {
    backgroundColor: 'rgba(96, 165, 250, 0.1)',
    borderBottomColor: 'rgba(96, 165, 250, 0.2)',
  },
  bannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  bannerText: {
    color: '#E4E8F1',
    fontSize: 12,
    flex: 1,
  },
  syncButton: {
    backgroundColor: '#60A5FA',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  syncButtonText: {
    color: '#0C101A',
    fontSize: 12,
    fontWeight: '700',
  },
});
