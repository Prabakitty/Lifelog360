import { addDays, format, startOfDay } from 'date-fns';

import type { FrequencyType, HabitFrequencyData } from '@/lib/frequencyEngine';
import { calculateHabitMetrics } from '@/lib/streakCalculator';
import { getDatabase } from '@/src/database/sqlite';
import { getHabitLogs, getHabits } from '@/src/services/localHabitService';

type TrendDirection = 'up' | 'down' | 'flat';

type MetricCard = {
  id: 'sleep' | 'finance' | 'habits' | 'notes' | 'mood' | 'water' | 'steps';
  title: string;
  value: string;
  subtitle: string;
  deltaLabel: string;
  deltaDirection: TrendDirection;
};

type SparklineSeries = {
  labels: string[];
  values: number[];
};

type NotesTag = {
  label: string;
  count: number;
};

type AnalyticsInsight = {
  id: string;
  text: string;
};

type MoodDistribution = {
  mood: string;
  emoji: string;
  count: number;
  percent: number;
};

type HabitCategoryStats = {
  category: string;
  avgCompletion: number;
  habitCount: number;
};

export type LocalAnalyticsDashboard = {
  rangeDays: number;
  generatedAt: string;
  cards: MetricCard[];
  sleepSeries: SparklineSeries;
  financeSeries: SparklineSeries;
  habitsSeries: SparklineSeries;
  notesSeries: SparklineSeries;
  moodSeries: SparklineSeries;
  waterSeries: SparklineSeries;
  stepsSeries: SparklineSeries;
  financeSummary: {
    income: number;
    expense: number;
    net: number;
  };
  notesTopTags: NotesTag[];
  insights: AnalyticsInsight[];
  moodDistribution: MoodDistribution[];
  waterDailyAvg: number;
  stepsDailyAvg: number;
  habitCategories: HabitCategoryStats[];
  sleepDailyAvg: number;
  activeDays: number;
  totalEntries: number;
};

type TimeRange = {
  startMs: number;
  endMs: number;
  startDateKey: string;
  endDateKey: string;
};

type RangeSeriesBase = {
  labels: string[];
  dateKeys: string[];
  startMs: number;
  endMs: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function moodToScore(mood: string): number {
  const key = mood.trim().toLowerCase();
  if (key === 'excellent') return 9;
  if (key === 'happy') return 8;
  if (key === 'neutral') return 6;
  if (key === 'sad') return 4;
  if (key === 'angry') return 3;
  return 5;
}

function buildRange(rangeDays: number, offsetDays: number): TimeRange {
  const now = new Date();
  const end = startOfDay(addDays(now, -offsetDays));
  end.setHours(23, 59, 59, 999);
  const start = startOfDay(addDays(end, -(rangeDays - 1)));

  return {
    startMs: start.getTime(),
    endMs: end.getTime(),
    startDateKey: format(start, 'yyyy-MM-dd'),
    endDateKey: format(end, 'yyyy-MM-dd'),
  };
}

function buildRangeSeries(range: TimeRange): RangeSeriesBase {
  const labels: string[] = [];
  const dateKeys: string[] = [];

  for (let ms = range.startMs; ms <= range.endMs; ms += DAY_MS) {
    const d = new Date(ms);
    labels.push(format(d, 'dd MMM'));
    dateKeys.push(format(d, 'yyyy-MM-dd'));
  }

  return {
    labels,
    dateKeys,
    startMs: range.startMs,
    endMs: range.endMs,
  };
}

function percentDelta(current: number, previous: number): number {
  if (previous <= 0 && current <= 0) return 0;
  if (previous <= 0) return 100;
  return ((current - previous) / previous) * 100;
}

function signedPercentLabel(delta: number): string {
  const rounded = Math.round(delta);
  if (rounded > 0) return `+${rounded}% vs prev`;
  if (rounded < 0) return `${rounded}% vs prev`;
  return 'No change vs prev';
}

function signedNumberLabel(delta: number, unit: string): string {
  const rounded = Math.round(delta * 10) / 10;
  if (rounded > 0) return `+${rounded}${unit} vs prev`;
  if (rounded < 0) return `${rounded}${unit} vs prev`;
  return 'No change vs prev';
}

function deltaDirection(current: number, previous: number): TrendDirection {
  if (current > previous) return 'up';
  if (current < previous) return 'down';
  return 'flat';
}

function buildDayMap(keys: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const key of keys) out[key] = 0;
  return out;
}

export async function getLocalAnalyticsDashboard(
  userId: string,
  rangeDays: number = 7,
): Promise<LocalAnalyticsDashboard> {
  const db = await getDatabase();

  const currentRange = buildRange(rangeDays, 0);
  const previousRange = buildRange(rangeDays, rangeDays);
  const base = buildRangeSeries(currentRange);

  const [sleepCurrentRows, sleepPrevRows] = await Promise.all([
    db.getAllAsync<{ timestamp: number; hours: number; quality: string }>(
      `SELECT timestamp, hours, quality FROM sleep_logs WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, currentRange.startMs, currentRange.endMs],
    ),
    db.getAllAsync<{ timestamp: number; hours: number; quality: string }>(
      `SELECT timestamp, hours, quality FROM sleep_logs WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, previousRange.startMs, previousRange.endMs],
    ),
  ]);

  const [financeCurrentRows, financePrevRows] = await Promise.all([
    db.getAllAsync<{ timestamp: number; transaction_type: string; amount: number }>(
      `SELECT timestamp, transaction_type, amount FROM financial_logs WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, currentRange.startMs, currentRange.endMs],
    ),
    db.getAllAsync<{ timestamp: number; transaction_type: string; amount: number }>(
      `SELECT timestamp, transaction_type, amount FROM financial_logs WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, previousRange.startMs, previousRange.endMs],
    ),
  ]);

  const [notesCurrentRows, notesPrevRows] = await Promise.all([
    db.getAllAsync<{ timestamp: number; tags: string }>(
      `SELECT timestamp, tags FROM daily_notes WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, currentRange.startMs, currentRange.endMs],
    ),
    db.getAllAsync<{ timestamp: number; tags: string }>(
      `SELECT timestamp, tags FROM daily_notes WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, previousRange.startMs, previousRange.endMs],
    ),
  ]);

  const [moodCurrentRows, moodPrevRows] = await Promise.all([
    db.getAllAsync<{ timestamp: number; mood: string }>(
      `SELECT timestamp, mood FROM mood_logs WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, currentRange.startMs, currentRange.endMs],
    ),
    db.getAllAsync<{ timestamp: number; mood: string }>(
      `SELECT timestamp, mood FROM mood_logs WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, previousRange.startMs, previousRange.endMs],
    ),
  ]);

  const [waterCurrentRows, waterPrevRows] = await Promise.all([
    db.getAllAsync<{ timestamp: number; amount: number }>(
      `SELECT timestamp, amount FROM water_logs WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, currentRange.startMs, currentRange.endMs],
    ),
    db.getAllAsync<{ timestamp: number; amount: number }>(
      `SELECT timestamp, amount FROM water_logs WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, previousRange.startMs, previousRange.endMs],
    ),
  ]);

  const [stepsCurrentRows, stepsPrevRows] = await Promise.all([
    db.getAllAsync<{ log_date: string; total_steps: number }>(
      `SELECT log_date, total_steps FROM steps_logs WHERE user_id = ? AND log_date BETWEEN ? AND ?`,
      [userId, currentRange.startDateKey, currentRange.endDateKey],
    ),
    db.getAllAsync<{ log_date: string; total_steps: number }>(
      `SELECT log_date, total_steps FROM steps_logs WHERE user_id = ? AND log_date BETWEEN ? AND ?`,
      [userId, previousRange.startDateKey, previousRange.endDateKey],
    ),
  ]);

  const sleepDayMap = buildDayMap(base.dateKeys);
  for (const row of sleepCurrentRows) {
    const key = format(new Date(row.timestamp), 'yyyy-MM-dd');
    sleepDayMap[key] = (sleepDayMap[key] ?? 0) + Number(row.hours ?? 0);
  }

  const financeDayMap = buildDayMap(base.dateKeys);
  let incomeCurrent = 0;
  let expenseCurrent = 0;
  for (const row of financeCurrentRows) {
    const amount = Number(row.amount ?? 0);
    const key = format(new Date(row.timestamp), 'yyyy-MM-dd');
    if ((row.transaction_type ?? '').toLowerCase() === 'income') {
      incomeCurrent += amount;
      financeDayMap[key] = (financeDayMap[key] ?? 0) + amount;
    } else {
      expenseCurrent += amount;
      financeDayMap[key] = (financeDayMap[key] ?? 0) - amount;
    }
  }

  let incomePrevious = 0;
  let expensePrevious = 0;
  for (const row of financePrevRows) {
    const amount = Number(row.amount ?? 0);
    if ((row.transaction_type ?? '').toLowerCase() === 'income') {
      incomePrevious += amount;
    } else {
      expensePrevious += amount;
    }
  }

  const notesDayMap = buildDayMap(base.dateKeys);
  const tagCounts: Record<string, number> = {};
  for (const row of notesCurrentRows) {
    const key = format(new Date(row.timestamp), 'yyyy-MM-dd');
    notesDayMap[key] = (notesDayMap[key] ?? 0) + 1;

    try {
      const tags = JSON.parse(row.tags || '[]');
      if (Array.isArray(tags)) {
        for (const tag of tags) {
          if (typeof tag === 'string' && tag.trim()) {
            const normalized = tag.trim();
            tagCounts[normalized] = (tagCounts[normalized] ?? 0) + 1;
          }
        }
      }
    } catch {
      // Ignore malformed tags payload.
    }
  }

  const moodDayMap = buildDayMap(base.dateKeys);
  const moodCounts: Record<string, number> = {};
  for (const row of moodCurrentRows) {
    const key = format(new Date(row.timestamp), 'yyyy-MM-dd');
    moodDayMap[key] = (moodDayMap[key] ?? 0) + moodToScore(row.mood);
    const normalizedMood = (row.mood || 'neutral').trim().toLowerCase();
    moodCounts[normalizedMood] = (moodCounts[normalizedMood] ?? 0) + 1;
  }

  const waterDayMap = buildDayMap(base.dateKeys);
  for (const row of waterCurrentRows) {
    const key = format(new Date(row.timestamp), 'yyyy-MM-dd');
    waterDayMap[key] = (waterDayMap[key] ?? 0) + Number(row.amount ?? 0);
  }

  const stepsDayMap = buildDayMap(base.dateKeys);
  for (const row of stepsCurrentRows) {
    const key = row.log_date;
    stepsDayMap[key] = Number(row.total_steps ?? 0);
  }

  const sleepCurrentAvg = sleepCurrentRows.length
    ? sleepCurrentRows.reduce((sum, row) => sum + Number(row.hours ?? 0), 0) / sleepCurrentRows.length
    : 0;
  const sleepPrevAvg = sleepPrevRows.length
    ? sleepPrevRows.reduce((sum, row) => sum + Number(row.hours ?? 0), 0) / sleepPrevRows.length
    : 0;

  const netCurrent = incomeCurrent - expenseCurrent;
  const netPrevious = incomePrevious - expensePrevious;

  const notesCurrentCount = notesCurrentRows.length;
  const notesPrevCount = notesPrevRows.length;

  const moodCurrentAvg = moodCurrentRows.length
    ? moodCurrentRows.reduce((sum, row) => sum + moodToScore(row.mood), 0) / moodCurrentRows.length
    : 0;
  const moodPrevAvg = moodPrevRows.length
    ? moodPrevRows.reduce((sum, row) => sum + moodToScore(row.mood), 0) / moodPrevRows.length
    : 0;

  const waterCurrentTotal = waterCurrentRows.reduce((sum, row) => sum + Number(row.amount ?? 0), 0);
  const waterPrevTotal = waterPrevRows.reduce((sum, row) => sum + Number(row.amount ?? 0), 0);

  const stepsCurrentTotal = stepsCurrentRows.reduce((sum, row) => sum + Number(row.total_steps ?? 0), 0);
  const stepsPrevTotal = stepsPrevRows.reduce((sum, row) => sum + Number(row.total_steps ?? 0), 0);

  const habits = await getHabits(userId);
  const habitLogsByHabit = await Promise.all(
    habits.map((habit) => getHabitLogs(habit.id, currentRange.startDateKey, currentRange.endDateKey)),
  );
  const prevHabitLogsByHabit = await Promise.all(
    habits.map((habit) => getHabitLogs(habit.id, previousRange.startDateKey, previousRange.endDateKey)),
  );

  const habitsDayMap = buildDayMap(base.dateKeys);
  let habitCompletionScore = 0;
  let habitCompletionScorePrev = 0;

  for (let index = 0; index < habits.length; index += 1) {
    const habit = habits[index];
    const currentLogs = habitLogsByHabit[index] ?? [];
    const previousLogs = prevHabitLogsByHabit[index] ?? [];

    for (const log of currentLogs) {
      habitsDayMap[log.completed_date] = (habitsDayMap[log.completed_date] ?? 0) + 1;
    }

    const rule = {
      frequency_type: habit.frequency_type as FrequencyType,
      frequency_data: JSON.parse(habit.frequency_data || '{}') as HabitFrequencyData,
    };

    const currentMetrics = calculateHabitMetrics({
      rule,
      completedDates: currentLogs.map((item) => item.completed_date),
      createdAt: habit.created_at,
      referenceDate: new Date(currentRange.endMs),
      lookbackDays: rangeDays,
    });

    const prevMetrics = calculateHabitMetrics({
      rule,
      completedDates: previousLogs.map((item) => item.completed_date),
      createdAt: habit.created_at,
      referenceDate: new Date(previousRange.endMs),
      lookbackDays: rangeDays,
    });

    habitCompletionScore += currentMetrics.completionScore;
    habitCompletionScorePrev += prevMetrics.completionScore;
  }

  const habitsCurrentAvg = habits.length > 0 ? habitCompletionScore / habits.length : 0;
  const habitsPrevAvg = habits.length > 0 ? habitCompletionScorePrev / habits.length : 0;

  const cards: MetricCard[] = [
    {
      id: 'sleep',
      title: 'Sleep Quality',
      value: `${sleepCurrentAvg.toFixed(1)}h`,
      subtitle: 'Average sleep per day',
      deltaLabel: signedNumberLabel(sleepCurrentAvg - sleepPrevAvg, 'h'),
      deltaDirection: deltaDirection(sleepCurrentAvg, sleepPrevAvg),
    },
    {
      id: 'finance',
      title: 'Finance Balance',
      value: `₹${Math.round(netCurrent).toLocaleString('en-IN')}`,
      subtitle: 'Net income after expense',
      deltaLabel: signedPercentLabel(percentDelta(netCurrent, netPrevious)),
      deltaDirection: deltaDirection(netCurrent, netPrevious),
    },
    {
      id: 'habits',
      title: 'Habit Consistency',
      value: `${Math.round(habitsCurrentAvg)}%`,
      subtitle: `${habits.length} active habits`,
      deltaLabel: signedPercentLabel(percentDelta(habitsCurrentAvg, habitsPrevAvg)),
      deltaDirection: deltaDirection(habitsCurrentAvg, habitsPrevAvg),
    },
    {
      id: 'notes',
      title: 'Daily Journaling',
      value: `${notesCurrentCount}`,
      subtitle: `${Object.values(notesDayMap).filter((count) => count > 0).length} active days`,
      deltaLabel: signedPercentLabel(percentDelta(notesCurrentCount, notesPrevCount)),
      deltaDirection: deltaDirection(notesCurrentCount, notesPrevCount),
    },
    {
      id: 'mood',
      title: 'Mood Stability',
      value: `${moodCurrentAvg.toFixed(1)} / 10`,
      subtitle: 'Average mood score',
      deltaLabel: signedPercentLabel(percentDelta(moodCurrentAvg, moodPrevAvg)),
      deltaDirection: deltaDirection(moodCurrentAvg, moodPrevAvg),
    },
    {
      id: 'water',
      title: 'Hydration Total',
      value: `${(waterCurrentTotal / 1000).toFixed(1)}L`,
      subtitle: 'Water intake in range',
      deltaLabel: signedPercentLabel(percentDelta(waterCurrentTotal, waterPrevTotal)),
      deltaDirection: deltaDirection(waterCurrentTotal, waterPrevTotal),
    },
    {
      id: 'steps',
      title: 'Movement Total',
      value: stepsCurrentTotal.toLocaleString('en-IN'),
      subtitle: 'Total steps in range',
      deltaLabel: signedPercentLabel(percentDelta(stepsCurrentTotal, stepsPrevTotal)),
      deltaDirection: deltaDirection(stepsCurrentTotal, stepsPrevTotal),
    },
  ];

  const notesTopTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([label, count]) => ({ label, count }));

  const insights: AnalyticsInsight[] = [];
  if (sleepCurrentAvg >= 7) {
    insights.push({ id: 'sleep', text: 'Sleep quality is strong this week. You are averaging above 7 hours.' });
  } else {
    insights.push({ id: 'sleep', text: 'Sleep is below ideal range. Aiming for +0.5h daily can improve recovery.' });
  }

  if (netCurrent >= 0) {
    insights.push({ id: 'finance', text: 'Financial trend is positive with net surplus in this period.' });
  } else {
    insights.push({ id: 'finance', text: 'Expenses are above income in this period. Review top spending categories.' });
  }

  if (habitsCurrentAvg >= 70) {
    insights.push({ id: 'habits', text: 'Habit consistency is excellent. Keep current cadence to protect streaks.' });
  } else {
    insights.push({ id: 'habits', text: 'Habit completion has room to improve. Focus on 1-2 high-impact habits first.' });
  }

  // Build mood distribution
  const moodEmojiMap: Record<string, string> = {
    excellent: '🤩',
    happy: '😊',
    neutral: '😐',
    sad: '😢',
    angry: '😠',
  };
  const totalMoodEntries = moodCurrentRows.length || 1;
  const moodDistribution: MoodDistribution[] = Object.entries(moodCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([mood, count]) => ({
      mood,
      emoji: moodEmojiMap[mood] || '😶',
      count,
      percent: Math.round((count / totalMoodEntries) * 100),
    }));

  // Habit category stats
  const categoryMap: Record<string, { total: number; count: number }> = {};
  for (let index = 0; index < habits.length; index += 1) {
    const habit = habits[index];
    const category = habit.category || 'General';
    if (!categoryMap[category]) {
      categoryMap[category] = { total: 0, count: 0 };
    }
    const currentLogs = habitLogsByHabit[index] ?? [];
    const rule = {
      frequency_type: habit.frequency_type as FrequencyType,
      frequency_data: JSON.parse(habit.frequency_data || '{}') as HabitFrequencyData,
    };
    const metrics = calculateHabitMetrics({
      rule,
      completedDates: currentLogs.map((item) => item.completed_date),
      createdAt: habit.created_at,
      referenceDate: new Date(currentRange.endMs),
      lookbackDays: rangeDays,
    });
    categoryMap[category].total += metrics.completionScore;
    categoryMap[category].count += 1;
  }
  const habitCategories: HabitCategoryStats[] = Object.entries(categoryMap)
    .map(([category, stats]) => ({
      category,
      avgCompletion: stats.count > 0 ? Math.round(stats.total / stats.count) : 0,
      habitCount: stats.count,
    }))
    .sort((a, b) => b.avgCompletion - a.avgCompletion);

  // Daily averages
  const activeSleepDays = Object.values(sleepDayMap).filter((v) => v > 0).length;
  const activeWaterDays = Object.values(waterDayMap).filter((v) => v > 0).length;
  const activeStepsDays = Object.values(stepsDayMap).filter((v) => v > 0).length;

  const waterDailyAvg = activeWaterDays > 0 ? waterCurrentTotal / activeWaterDays : 0;
  const stepsDailyAvg = activeStepsDays > 0 ? stepsCurrentTotal / activeStepsDays : 0;
  const sleepDailyAvg = activeSleepDays > 0 ? sleepCurrentAvg : 0;

  // Count total entries and active days
  const allDaysActive = new Set([
    ...Object.entries(sleepDayMap).filter(([_, v]) => v > 0).map(([k]) => k),
    ...Object.entries(notesDayMap).filter(([_, v]) => v > 0).map(([k]) => k),
    ...Object.entries(moodDayMap).filter(([_, v]) => v > 0).map(([k]) => k),
    ...Object.entries(waterDayMap).filter(([_, v]) => v > 0).map(([k]) => k),
    ...Object.entries(stepsDayMap).filter(([_, v]) => v > 0).map(([k]) => k),
    ...Object.entries(habitsDayMap).filter(([_, v]) => v > 0).map(([k]) => k),
  ]);
  const activeDays = allDaysActive.size;
  const totalEntries =
    sleepCurrentRows.length +
    notesCurrentRows.length +
    moodCurrentRows.length +
    waterCurrentRows.length +
    stepsCurrentRows.length +
    financeCurrentRows.length;

  return {
    rangeDays,
    generatedAt: new Date().toISOString(),
    cards,
    sleepSeries: { labels: base.labels, values: base.dateKeys.map((key) => sleepDayMap[key] ?? 0) },
    financeSeries: { labels: base.labels, values: base.dateKeys.map((key) => financeDayMap[key] ?? 0) },
    habitsSeries: { labels: base.labels, values: base.dateKeys.map((key) => habitsDayMap[key] ?? 0) },
    notesSeries: { labels: base.labels, values: base.dateKeys.map((key) => notesDayMap[key] ?? 0) },
    moodSeries: { labels: base.labels, values: base.dateKeys.map((key) => moodDayMap[key] ?? 0) },
    waterSeries: { labels: base.labels, values: base.dateKeys.map((key) => waterDayMap[key] ?? 0) },
    stepsSeries: { labels: base.labels, values: base.dateKeys.map((key) => stepsDayMap[key] ?? 0) },
    financeSummary: {
      income: incomeCurrent,
      expense: expenseCurrent,
      net: netCurrent,
    },
    notesTopTags,
    insights,
    moodDistribution,
    waterDailyAvg,
    stepsDailyAvg,
    habitCategories,
    sleepDailyAvg,
    activeDays,
    totalEntries,
  };
}
