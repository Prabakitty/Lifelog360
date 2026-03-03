import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import React, { memo, useMemo } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';

import type { DailyLog } from '@/store/daily-logs-slice';

import { DailyLogsTheme, getMoodColor } from './types';

type LogCardProps = {
  log: DailyLog;
  theme: DailyLogsTheme;
  onEdit: (log: DailyLog) => void;
  onDelete: (log: DailyLog) => void;
  onTogglePin: (log: DailyLog) => void;
  onToggleLock: (log: DailyLog) => void;
};

function LogCardComponent({ log, theme, onEdit, onDelete, onTogglePin, onToggleLock }: LogCardProps) {
  const moodColor = getMoodColor(log.mood_emoji);

  const formattedTime = useMemo(() => {
    const date = new Date(log.timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }, [log.timestamp]);

  const showMenu = () => {
    Alert.alert('Premium options', 'Choose an action', [
      {
        text: log.pinned ? 'Unpin' : 'Pin',
        onPress: () => onTogglePin(log),
      },
      {
        text: log.is_locked ? 'Unlock' : 'Lock',
        onPress: () => onToggleLock(log),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const renderImagePreview = () => {
    if (!log.images || log.images.length === 0) {
      return null;
    }

    if (log.images.length === 1) {
      return <ExpoImage source={{ uri: log.images[0].uri }} style={styles.singleImage} contentFit="cover" />;
    }

    return (
      <View style={styles.collageRow}>
        {log.images.slice(0, 3).map((image, idx) => (
          <ExpoImage key={`${image.uri}-${idx}`} source={{ uri: image.uri }} style={styles.collageImage} contentFit="cover" />
        ))}
      </View>
    );
  };

  const leftAction = () => (
    <View style={[styles.actionPane, { backgroundColor: '#1D4ED8' }]}>
      <Ionicons name="create-outline" size={20} color="#FFFFFF" />
      <Text style={styles.actionText}>Edit</Text>
    </View>
  );

  const rightAction = () => (
    <View style={[styles.actionPane, { backgroundColor: '#B91C1C' }]}>
      <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
      <Text style={styles.actionText}>Delete</Text>
    </View>
  );

  return (
    <Swipeable
      friction={2}
      leftThreshold={40}
      rightThreshold={40}
      renderLeftActions={leftAction}
      renderRightActions={rightAction}
      onSwipeableOpen={(direction) => {
        if (direction === 'left') {
          onEdit(log);
          return;
        }
        onDelete(log);
      }}
    >
      <Pressable
        style={[
          styles.card,
          {
            backgroundColor: theme.cardBg,
            borderColor: theme.border,
          },
        ]}
        onLongPress={showMenu}
      >
        <View style={[styles.moodStrip, { backgroundColor: moodColor }]} />

        <View style={styles.contentWrap}>
          <View style={styles.headerRow}>
            <Text style={[styles.time, { color: theme.textSecondary }]}>{formattedTime}</Text>
            <View style={styles.rightMeta}>
              {log.pinned && <Ionicons name="pin" size={14} color="#FBBF24" />}
              {log.is_locked && <Ionicons name="lock-closed" size={14} color={theme.textSecondary} />}
              {log.mood_emoji ? <Text style={styles.moodEmoji}>{log.mood_emoji}</Text> : null}
            </View>
          </View>

          <Text style={[styles.title, { color: theme.textPrimary }]} numberOfLines={1}>
            {log.title || 'Untitled Log'}
          </Text>

          <Text style={[styles.description, { color: theme.textSecondary }]} numberOfLines={2}>
            {log.content}
          </Text>

          {renderImagePreview()}

          {log.tags.length > 0 && (
            <View style={styles.tagsRow}>
              {log.tags.slice(0, 4).map((tag) => (
                <View key={tag} style={[styles.tag, { backgroundColor: theme.chipBg }]}> 
                  <Text style={[styles.tagText, { color: theme.textSecondary }]}>{tag}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </Pressable>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 12,
  },
  moodStrip: {
    width: 6,
  },
  contentWrap: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  rightMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  moodEmoji: {
    fontSize: 18,
  },
  time: {
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
  },
  singleImage: {
    width: '100%',
    height: 120,
    borderRadius: 14,
    marginTop: 10,
  },
  collageRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  collageImage: {
    flex: 1,
    height: 86,
    borderRadius: 12,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  tag: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionPane: {
    width: 92,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginBottom: 12,
    borderRadius: 16,
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});

export const LogCard = memo(LogCardComponent);
