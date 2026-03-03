import { Image as ExpoImage } from 'expo-image';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { DailyLog } from '@/store/daily-logs-slice';

import { DailyLogsTheme } from './types';

type StoryArchiveViewProps = {
  logs: DailyLog[];
  theme: DailyLogsTheme;
};

const STORY_INTERVAL_MS = 5000;

export function StoryArchiveView({ logs, theme }: StoryArchiveViewProps) {
  const stories = useMemo(() => {
    return logs
      .filter((log) => log.images.length > 0)
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [logs]);

  const [dayIndex, setDayIndex] = useState(0);
  const [imageIndex, setImageIndex] = useState(0);

  const activeStory = stories[dayIndex];
  const activeImages = activeStory?.images ?? [];

  useEffect(() => {
    setImageIndex(0);
  }, [dayIndex]);

  useEffect(() => {
    if (!activeStory || activeImages.length === 0) {
      return;
    }

    const timer = setInterval(() => {
      setImageIndex((prev) => {
        if (prev < activeImages.length - 1) {
          return prev + 1;
        }

        setDayIndex((day) => (day + 1 < stories.length ? day + 1 : 0));
        return 0;
      });
    }, STORY_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [activeStory, activeImages.length, stories.length]);

  if (!activeStory) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>No stories yet</Text>
        <Text style={[styles.emptyDesc, { color: theme.textSecondary }]}>Add images to see Story Archive.</Text>
      </View>
    );
  }

  const activeImageUri = activeImages[imageIndex]?.uri;

  return (
    <View style={styles.container}>
      <View style={styles.progressWrap}>
        {activeImages.map((image, idx) => (
          <View key={`${image.uri}-${idx}`} style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: idx < imageIndex ? '100%' : idx === imageIndex ? '70%' : '0%',
                },
              ]}
            />
          </View>
        ))}
      </View>

      {activeImageUri ? <ExpoImage source={{ uri: activeImageUri }} style={styles.storyImage} contentFit="cover" /> : null}
      <View style={styles.overlay} />

      <View style={styles.meta}>
        <Text style={styles.dateText}>
          {new Date(activeStory.timestamp).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
        </Text>
        <Text style={styles.titleText}>{activeStory.title || 'Untitled'}</Text>
        <Text style={styles.moodText}>{activeStory.mood_emoji ?? '🙂'}</Text>
      </View>

      <Pressable
        style={styles.leftTap}
        onPress={() => {
          if (imageIndex > 0) {
            setImageIndex((prev) => prev - 1);
            return;
          }
          setDayIndex((prev) => (prev > 0 ? prev - 1 : stories.length - 1));
        }}
      />
      <Pressable
        style={styles.rightTap}
        onPress={() => {
          if (imageIndex < activeImages.length - 1) {
            setImageIndex((prev) => prev + 1);
            return;
          }
          setDayIndex((prev) => (prev + 1 < stories.length ? prev + 1 : 0));
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    borderRadius: 20,
    overflow: 'hidden',
    minHeight: 420,
    marginBottom: 140,
  },
  progressWrap: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    gap: 4,
    zIndex: 3,
  },
  progressTrack: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.3)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
  },
  storyImage: {
    width: '100%',
    height: '100%',
    minHeight: 420,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  meta: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 14,
    zIndex: 3,
  },
  dateText: {
    color: '#D1D5DB',
    fontSize: 12,
    fontWeight: '600',
  },
  titleText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 6,
  },
  moodText: {
    marginTop: 8,
    fontSize: 24,
  },
  leftTap: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '42%',
  },
  rightTap: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: '42%',
  },
  emptyWrap: {
    alignItems: 'center',
    paddingTop: 90,
    paddingBottom: 140,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  emptyDesc: {
    marginTop: 8,
    fontSize: 13,
  },
});
