import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { HeatmapGrid } from '@/components/HeatmapGrid';
import type { Habit, HabitAchievement, HabitLog, HabitMetrics } from '@/hooks/useHabits';

type Props = {
  habit: Habit;
  logs: HabitLog[];
  metrics: HabitMetrics;
  achievements: HabitAchievement[];
  selectedDateKey: string;
  onBack: () => void;
  onDone: () => Promise<void>;
  onUndo: () => Promise<void>;
  onAddNote: () => void;
};

const badgeLabel: Record<HabitAchievement['type'], string> = {
  '7_day': '7 Day Streak',
  '30_day': '30 Day Streak',
  '100_complete': '100 Completions',
};

export function HabitDetailScreen({
  habit,
  logs,
  metrics,
  achievements,
  selectedDateKey,
  onBack,
  onDone,
  onUndo,
  onAddNote,
}: Props) {
  const [selectedHeatmapDate, setSelectedHeatmapDate] = useState<string | null>(null);
  const completedDates = useMemo(() => logs.map((item) => item.completed_date), [logs]);
  const isDone = completedDates.includes(selectedDateKey);
  const selectedDateLog = selectedHeatmapDate
    ? logs.find((item) => item.completed_date === selectedHeatmapDate)
    : null;

  const timeline = useMemo(() => {
    const points = [{ label: 'Task Started', at: habit.created_at }];

    if (metrics.currentStreak >= 3) {
      points.push({ label: 'Ongoing Streak', at: new Date().toISOString() });
    }

    for (const achievement of achievements) {
      points.push({ label: `${badgeLabel[achievement.type]} unlocked`, at: achievement.achieved_at });
    }

    return points.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  }, [achievements, habit.created_at, metrics.currentStreak]);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={onBack}>
          <Ionicons name="chevron-back" color="#E5E7EB" size={24} />
        </Pressable>
        <Text style={styles.headerTitle}>Habit Detail</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={[styles.heroIcon, { backgroundColor: `${habit.color ?? '#22C55E'}30` }]}>
            <Ionicons name={(habit.icon as never) ?? 'checkmark-circle'} size={24} color={habit.color ?? '#22C55E'} />
          </View>
          <Text style={styles.heroTitle}>{habit.title}</Text>
          <Text style={[styles.heroStatus, { color: isDone ? '#22C55E' : '#F59E0B' }]}>{isDone ? 'Completed' : 'Pending'}</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Current streak</Text>
            <Text style={styles.statValue}>{metrics.currentStreak}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Best streak</Text>
            <Text style={styles.statValue}>{metrics.bestStreak}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Score</Text>
            <Text style={styles.statValue}>{metrics.completionScore}%</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Achievement badges</Text>
        <View style={styles.badgesWrap}>
          {achievements.length === 0 && <Text style={styles.empty}>No badges yet</Text>}
          {achievements.map((item) => (
            <View key={item.id} style={styles.badge}>
              <Ionicons name="ribbon" size={16} color="#FBBF24" />
              <Text style={styles.badgeText}>{badgeLabel[item.type]}</Text>
            </View>
          ))}
        </View>

        <View style={styles.actionRow}>
          <Pressable onPress={isDone ? onUndo : onDone} style={styles.primaryAction}>
            <Text style={styles.primaryActionText}>{isDone ? 'Undo' : 'Done'}</Text>
          </Pressable>
          <Pressable onPress={onAddNote} style={styles.secondaryAction}>
            <Text style={styles.secondaryActionText}>Add Note</Text>
          </Pressable>
          <Pressable style={styles.disabledAction}>
            <Text style={styles.disabledActionText}>Add Photo (Soon)</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>Calendar Heatmap</Text>
        <View style={styles.calendarCard}>
          <HeatmapGrid completedDates={completedDates} onPressDate={setSelectedHeatmapDate} />
        </View>
        {selectedHeatmapDate ? (
          <View style={styles.dateDetailsCard}>
            <Text style={styles.dateDetailsTitle}>{selectedHeatmapDate}</Text>
            <Text style={styles.dateDetailsText}>
              {selectedDateLog
                ? `Completed${selectedDateLog.note ? ` · Note: ${selectedDateLog.note}` : ''}`
                : 'Missed'}
            </Text>
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>Timeline</Text>
        <View style={styles.timelineCard}>
          {timeline.map((item) => (
            <View key={`${item.label}-${item.at}`} style={styles.timelineItem}>
              <View style={styles.timelineDot} />
              <View>
                <Text style={styles.timelineLabel}>{item.label}</Text>
                <Text style={styles.timelineAt}>{new Date(item.at).toLocaleDateString()}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#060B14',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
  },
  headerTitle: {
    color: '#F9FAFB',
    fontSize: 18,
    fontWeight: '800',
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 140,
  },
  hero: {
    backgroundColor: '#101827',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#1F2937',
    padding: 18,
    alignItems: 'center',
    marginBottom: 14,
  },
  heroIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    color: '#F9FAFB',
    fontSize: 21,
    fontWeight: '800',
    marginTop: 10,
  },
  heroStatus: {
    fontWeight: '700',
    marginTop: 6,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statCard: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: '#101827',
    borderWidth: 1,
    borderColor: '#1F2937',
    paddingVertical: 12,
    alignItems: 'center',
  },
  statLabel: {
    color: '#94A3B8',
    fontSize: 12,
  },
  statValue: {
    color: '#F9FAFB',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
  },
  sectionTitle: {
    color: '#E5E7EB',
    fontSize: 17,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  badgesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#2C3B56',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#13213B',
  },
  badgeText: {
    color: '#F9FAFB',
    fontSize: 12,
    fontWeight: '600',
  },
  empty: {
    color: '#6B7280',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  primaryAction: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  primaryActionText: {
    color: '#052E16',
    fontWeight: '800',
  },
  secondaryAction: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2B364B',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  secondaryActionText: {
    color: '#CBD5E1',
    fontWeight: '700',
  },
  disabledAction: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1F2937',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    backgroundColor: '#0F172A',
  },
  disabledActionText: {
    color: '#64748B',
    fontWeight: '600',
    fontSize: 12,
  },
  calendarCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1F2937',
    overflow: 'hidden',
    backgroundColor: '#0E1422',
  },
  dateDetailsCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1F2937',
    backgroundColor: '#101827',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 10,
  },
  dateDetailsTitle: {
    color: '#E5E7EB',
    fontWeight: '700',
    fontSize: 13,
  },
  dateDetailsText: {
    color: '#94A3B8',
    marginTop: 4,
    fontSize: 12,
  },
  timelineCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1F2937',
    backgroundColor: '#0E1422',
    padding: 12,
    gap: 10,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#22C55E',
  },
  timelineLabel: {
    color: '#F9FAFB',
    fontWeight: '600',
  },
  timelineAt: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 1,
  },
});
