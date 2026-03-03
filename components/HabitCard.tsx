import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { memo, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { HeatmapGrid } from '@/components/HeatmapGrid';
import type { Habit, HabitMetrics } from '@/hooks/useHabits';

type Props = {
  habit: Habit;
  metrics: HabitMetrics;
  completedDates: string[];
  isDoneForSelectedDate: boolean;
  onDone: () => Promise<void>;
  onUndo: () => Promise<void>;
  onAddNote: () => void;
  onOpenDetail: () => void;
  isDark?: boolean;
};

const confettiColors = ['#22C55E', '#7DEAFF', '#F59E0B', '#A78BFA'];

function HabitCardBase({
  habit,
  metrics,
  completedDates,
  isDoneForSelectedDate,
  onDone,
  onUndo,
  onAddNote,
  onOpenDetail,
  isDark = false,
}: Props) {
  const fill = useSharedValue(isDoneForSelectedDate ? 1 : 0);
  const burst = useSharedValue(0);

  useEffect(() => {
    fill.value = withTiming(isDoneForSelectedDate ? 1 : 0, { duration: 260 });
  }, [fill, isDoneForSelectedDate]);

  const doneFillStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.3 + fill.value * 0.7 }],
    opacity: fill.value,
  }));

  const burstStyle = useAnimatedStyle(() => ({
    opacity: burst.value,
    transform: [{ scale: 0.8 + burst.value * 0.6 }],
  }));

  const handleDone = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    burst.value = 1;
    burst.value = withTiming(0, { duration: 600 });
    await onDone();
  };

  const handleUndo = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await onUndo();
  };

  return (
    <Pressable style={[styles.card, isDark ? styles.cardDark : styles.cardLight]} onPress={onOpenDetail}>
      <View style={styles.row}>
        <View style={styles.leftRow}>
          <View style={[styles.iconCircle, { backgroundColor: `${habit.color ?? '#22C55E'}33` }]}>
            <Ionicons name={(habit.icon as never) ?? 'checkmark-circle'} size={18} color={habit.color ?? '#22C55E'} />
          </View>
          <View>
            <Text style={[styles.title, isDark ? styles.titleDark : styles.titleLight]}>{habit.title}</Text>
            <Text style={[styles.streak, isDark ? styles.streakDark : styles.streakLight]}>Streak {metrics.currentStreak} · Best {metrics.bestStreak}</Text>
          </View>
        </View>

        <Pressable onPress={onAddNote} style={[styles.noteButton, isDark ? styles.noteButtonDark : styles.noteButtonLight]}>
          <Text style={[styles.noteButtonText, isDark ? styles.noteButtonTextDark : styles.noteButtonTextLight]}>Quick Note</Text>
        </Pressable>
      </View>

      <View style={styles.heatmapWrap}>
        <HeatmapGrid compact completedDates={completedDates} />
      </View>

      <View style={styles.footerRow}>
        <Text style={[styles.score, isDark ? styles.scoreDark : styles.scoreLight]}>{metrics.completionScore}% score</Text>
        <Pressable onPress={handleDone} onLongPress={handleUndo} delayLongPress={300}>
          <View style={[styles.doneCircleOuter, isDark ? styles.doneCircleOuterDark : styles.doneCircleOuterLight]}>
            <Animated.View style={[styles.doneCircleFill, doneFillStyle, { backgroundColor: habit.color ?? '#22C55E' }]} />
            <Ionicons name="checkmark" color="#FFFFFF" size={18} style={styles.doneIcon} />
            <Animated.View style={[styles.confettiWrap, burstStyle]}>
              {confettiColors.map((color, index) => (
                <View
                  key={color}
                  style={[
                    styles.confettiDot,
                    {
                      backgroundColor: color,
                      transform: [
                        { translateX: Math.cos((index * Math.PI) / 2) * 18 },
                        { translateY: Math.sin((index * Math.PI) / 2) * 18 },
                      ],
                    },
                  ]}
                />
              ))}
            </Animated.View>
          </View>
        </Pressable>
      </View>
    </Pressable>
  );
}

export const HabitCard = memo(HabitCardBase);

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  cardDark: {
    backgroundColor: '#0F172A',
    borderColor: '#1F2937',
  },
  cardLight: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  titleDark: {
    color: '#F9FAFB',
  },
  titleLight: {
    color: '#0F172A',
  },
  streak: {
    marginTop: 2,
    fontSize: 12,
  },
  streakDark: {
    color: '#9CA3AF',
  },
  streakLight: {
    color: '#6B7280',
  },
  noteButton: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  noteButtonDark: {
    borderColor: '#2B364B',
  },
  noteButtonLight: {
    borderColor: '#D1D5DB',
  },
  noteButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  noteButtonTextDark: {
    color: '#9CA3AF',
  },
  noteButtonTextLight: {
    color: '#4B5563',
  },
  heatmapWrap: {
    marginTop: 12,
  },
  footerRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  score: {
    fontWeight: '700',
    fontSize: 12,
  },
  scoreDark: {
    color: '#7DEAFF',
  },
  scoreLight: {
    color: '#06B6D4',
  },
  doneCircleOuter: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  doneCircleOuterDark: {
    borderColor: '#2B364B',
    backgroundColor: '#0D1321',
  },
  doneCircleOuterLight: {
    borderColor: '#D1D5DB',
    backgroundColor: '#F3F4F6',
  },
  doneCircleFill: {
    position: 'absolute',
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  doneIcon: {
    zIndex: 2,
  },
  confettiWrap: {
    position: 'absolute',
    width: 70,
    height: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confettiDot: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 4,
  },
});
