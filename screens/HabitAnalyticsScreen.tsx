import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import type { Habit, HabitLog, HabitMetrics } from '@/hooks/useHabits';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Props = {
  habits: Habit[];
  logsByHabit: Record<string, HabitLog[]>;
  metricsByHabit: Record<string, HabitMetrics>;
  weeklyPercent: number;
  monthlyPercent: number;
  onBack: () => void;
};

function ProgressRing({ value, color, label }: { value: number; color: string; label: string }) {
  const size = 106;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = useSharedValue(0);

  React.useEffect(() => {
    progress.value = withTiming(value, { duration: 500 });
  }, [progress, value]);

  const animatedProps = useAnimatedProps(() => {
    const strokeDashoffset = circumference - (progress.value / 100) * circumference;
    return { strokeDashoffset };
  });

  return (
    <View style={styles.ringWrap}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#1F2937"
          strokeWidth={stroke}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={animatedProps}
          strokeLinecap="round"
          rotation="-90"
          originX={size / 2}
          originY={size / 2}
        />
      </Svg>
      <View style={styles.ringCenter}>
        <Text style={styles.ringValue}>{value}%</Text>
        <Text style={styles.ringLabel}>{label}</Text>
      </View>
    </View>
  );
}

export function HabitAnalyticsScreen({ habits, logsByHabit, metricsByHabit, weeklyPercent, monthlyPercent, onBack }: Props) {
  const categoryData = useMemo(() => {
    const map: Record<string, { done: number; total: number }> = {};

    for (const habit of habits) {
      const key = habit.category ?? 'General';
      if (!map[key]) map[key] = { done: 0, total: 0 };
      const metrics = metricsByHabit[habit.id];
      if (!metrics) continue;
      map[key].done += metrics.completedInRange;
      map[key].total += metrics.scheduledInRange;
    }

    return Object.entries(map).map(([category, values]) => ({
      category,
      score: values.total > 0 ? Math.round((values.done / values.total) * 100) : 0,
    }));
  }, [habits, metricsByHabit]);

  const activeStreakCount = useMemo(
    () => habits.filter((habit) => (metricsByHabit[habit.id]?.currentStreak ?? 0) > 0).length,
    [habits, metricsByHabit]
  );

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={onBack}>
          <Ionicons name="chevron-back" color="#E5E7EB" size={24} />
        </Pressable>
        <Text style={styles.headerTitle}>Habit Analytics</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.ringsRow}>
          <ProgressRing value={weeklyPercent} color="#22C55E" label="Weekly" />
          <ProgressRing value={monthlyPercent} color="#7DEAFF" label="Monthly" />
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Total Habits</Text>
            <Text style={styles.statValue}>{habits.length}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Active Streaks</Text>
            <Text style={styles.statValue}>{activeStreakCount}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Total Completions</Text>
            <Text style={styles.statValue}>{Object.values(logsByHabit).reduce((sum, logs) => sum + logs.length, 0)}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Category performance</Text>
        <View style={styles.card}>
          {categoryData.length === 0 && <Text style={styles.empty}>No category data yet</Text>}
          {categoryData.map((item) => (
            <View key={item.category} style={styles.categoryRow}>
              <Text style={styles.categoryName}>{item.category}</Text>
              <Text style={styles.categoryScore}>{item.score}%</Text>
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
  ringsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  ringWrap: {
    flex: 1,
    backgroundColor: '#101827',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1F2937',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
  },
  ringValue: {
    color: '#F9FAFB',
    fontSize: 22,
    fontWeight: '800',
  },
  ringLabel: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  statsGrid: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 8,
  },
  statCard: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: '#101827',
    borderWidth: 1,
    borderColor: '#1F2937',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  statLabel: {
    color: '#94A3B8',
    fontSize: 12,
    textAlign: 'center',
  },
  statValue: {
    color: '#F9FAFB',
    marginTop: 6,
    fontSize: 20,
    fontWeight: '800',
  },
  sectionTitle: {
    color: '#E5E7EB',
    fontWeight: '700',
    fontSize: 17,
    marginTop: 16,
    marginBottom: 8,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1F2937',
    backgroundColor: '#101827',
    padding: 12,
    gap: 10,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryName: {
    color: '#CBD5E1',
    fontWeight: '600',
  },
  categoryScore: {
    color: '#22C55E',
    fontWeight: '700',
  },
  empty: {
    color: '#64748B',
  },
});
