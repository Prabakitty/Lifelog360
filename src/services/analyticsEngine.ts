/**
 * LifeLog360 Analytics Engine
 * 
 * DATA ENGINEERING CONCEPTS IMPLEMENTED:
 * 
 * 1. LOCAL DATA AGGREGATION
 *    - Aggregates raw logs into computed metrics
 *    - Uses SQL GROUP BY, SUM, AVG, COUNT
 *    - Reduces data volume for fast dashboard rendering
 * 
 * 2. DERIVED METRICS (FEATURE ENGINEERING)
 *    - Life Score: Composite score from multiple dimensions
 *    - Consistency Index: Standard deviation-based stability metric
 *    - Productivity Score: Weighted combination of habits + notes
 * 
 * 3. TIME WINDOW COMPARISON
 *    - Current 7-day window vs Previous 7-day window
 *    - Delta calculation: ((current - previous) / previous) * 100
 *    - Trend direction detection (up/down/flat)
 * 
 * 4. DETERMINISTIC INSIGHT GENERATION
 *    - Rule-based insight templates
 *    - Threshold-based message selection
 *    - No ML required - pure conditional logic
 * 
 * 5. OFFLINE-FIRST ARCHITECTURE
 *    - All queries run on local SQLite
 *    - No network dependency for analytics
 *    - Sync to cloud happens separately
 */

import type { FrequencyType, HabitFrequencyData } from '@/lib/frequencyEngine';
import { calculateHabitMetrics } from '@/lib/streakCalculator';
import { getDatabase } from '@/src/database/sqlite';
import { getHabitLogs, getHabits } from '@/src/services/localHabitService';
import { addDays, format, startOfDay } from 'date-fns';

// ========================================
// TYPE DEFINITIONS
// ========================================

export type TrendDirection = 'up' | 'down' | 'flat';

export interface LifeScoreBreakdown {
  total: number;
  sleep: number;
  habits: number;
  water: number;
  steps: number;
  mood: number;
  productivity: number;
}

export interface KPICard {
  id: string;
  title: string;
  value: string;
  numericValue: number;
  unit: string;
  icon: string;
  color: string;
  sparkline: number[];
  delta: number;
  deltaLabel: string;
  direction: TrendDirection;
}

export interface ChartSeries {
  labels: string[];
  values: number[];
  color: string;
}

export interface MoodDistribution {
  mood: string;
  emoji: string;
  count: number;
  percent: number;
  color: string;
}

export interface HabitCategoryPerformance {
  category: string;
  completion: number;
  habitCount: number;
  color: string;
}

export interface FinanceSummary {
  income: number;
  expense: number;
  net: number;
  incomeTrend: number[];
  expenseTrend: number[];
}

export interface JournalInsights {
  totalNotes: number;
  activeDays: number;
  avgNotesPerDay: number;
  topTags: { tag: string; count: number }[];
  activityHeatmap: number[];
}

export interface GeneratedInsight {
  id: string;
  icon: string;
  text: string;
  type: 'positive' | 'negative' | 'neutral';
  category: string;
}

export interface AnalyticsDashboard {
  // Meta
  generatedAt: string;
  rangeDays: number;
  userId: string;
  
  // Gamification
  lifeScore: LifeScoreBreakdown;
  weeklyProgress: number; // delta from last week
  streakDays: number;
  
  // KPI Cards
  kpiCards: KPICard[];
  
  // Charts
  sleepTrend: ChartSeries;
  stepsTrend: ChartSeries;
  waterTrend: ChartSeries;
  moodTrend: ChartSeries;
  
  // Detailed Sections
  moodDistribution: MoodDistribution[];
  habitCategories: HabitCategoryPerformance[];
  financeSummary: FinanceSummary;
  journalInsights: JournalInsights;
  
  // AI-Style Insights
  insights: GeneratedInsight[];
  
  // Stats
  totalEntries: number;
  activeDays: number;
}

// ========================================
// CONSTANTS
// ========================================

const DAY_MS = 24 * 60 * 60 * 1000;

const MOOD_CONFIG: Record<string, { score: number; emoji: string; color: string }> = {
  excellent: { score: 100, emoji: '🤩', color: '#10B981' },
  happy: { score: 80, emoji: '😊', color: '#34D399' },
  neutral: { score: 60, emoji: '😐', color: '#FBBF24' },
  sad: { score: 40, emoji: '😢', color: '#F97316' },
  angry: { score: 20, emoji: '😠', color: '#EF4444' },
};

const CATEGORY_COLORS = [
  '#8B5CF6', '#EC4899', '#06B6D4', '#10B981', '#F59E0B', '#EF4444',
];

// ========================================
// UTILITY FUNCTIONS
// ========================================

interface TimeRange {
  startMs: number;
  endMs: number;
  startKey: string;
  endKey: string;
}

function buildTimeRange(rangeDays: number, offsetDays: number): TimeRange {
  const now = new Date();
  const end = startOfDay(addDays(now, -offsetDays));
  end.setHours(23, 59, 59, 999);
  const start = startOfDay(addDays(end, -(rangeDays - 1)));

  return {
    startMs: start.getTime(),
    endMs: end.getTime(),
    startKey: format(start, 'yyyy-MM-dd'),
    endKey: format(end, 'yyyy-MM-dd'),
  };
}

function buildDateKeys(range: TimeRange): string[] {
  const keys: string[] = [];
  for (let ms = range.startMs; ms <= range.endMs; ms += DAY_MS) {
    keys.push(format(new Date(ms), 'yyyy-MM-dd'));
  }
  return keys;
}

function buildLabels(range: TimeRange): string[] {
  const labels: string[] = [];
  for (let ms = range.startMs; ms <= range.endMs; ms += DAY_MS) {
    labels.push(format(new Date(ms), 'EEE'));
  }
  return labels;
}

/**
 * DATA ENGINEERING: Delta Calculation
 * Computes percentage change between two values
 * Handles edge cases (division by zero, negative values)
 */
function calculateDelta(current: number, previous: number): number {
  if (previous === 0 && current === 0) return 0;
  if (previous === 0) return 100; // Infinite growth capped at 100%
  return ((current - previous) / Math.abs(previous)) * 100;
}

function getDirection(delta: number): TrendDirection {
  if (delta > 2) return 'up';
  if (delta < -2) return 'down';
  return 'flat';
}

function formatDelta(delta: number, unit: string = ''): string {
  const rounded = Math.round(Math.abs(delta));
  const sign = delta >= 0 ? '+' : '-';
  return `${sign}${rounded}${unit} vs last week`;
}

function initDayMap(keys: string[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const key of keys) map[key] = 0;
  return map;
}

// ========================================
// LIFE SCORE CALCULATION
// ========================================

/**
 * DATA ENGINEERING: Composite Score (Feature Engineering)
 * 
 * Life Score combines multiple dimensions into a single metric.
 * Each dimension is normalized to 0-100 scale.
 * 
 * Weights:
 * - Sleep: 20% (health foundation)
 * - Habits: 25% (consistency indicator)
 * - Water: 10% (hydration)
 * - Steps: 15% (activity)
 * - Mood: 15% (mental health)
 * - Productivity: 15% (output)
 */
function calculateLifeScore(
  sleepAvg: number,
  habitCompletion: number,
  waterTotal: number,
  stepsTotal: number,
  moodAvg: number,
  notesCount: number,
  rangeDays: number
): LifeScoreBreakdown {
  // Normalize each dimension to 0-100
  
  // Sleep: Target 7-9 hours
  const sleepScore = Math.min(100, Math.max(0, (sleepAvg / 8) * 100));
  
  // Habits: Already 0-100 from completion percentage
  const habitsScore = Math.min(100, habitCompletion);
  
  // Water: Target 2000ml/day (2L)
  const waterPerDay = waterTotal / rangeDays;
  const waterScore = Math.min(100, (waterPerDay / 2000) * 100);
  
  // Steps: Target 10000/day
  const stepsPerDay = stepsTotal / rangeDays;
  const stepsScore = Math.min(100, (stepsPerDay / 10000) * 100);
  
  // Mood: Already 0-100 from mood scoring
  const moodScore = moodAvg;
  
  // Productivity: Target 1 note/day
  const notesPerDay = notesCount / rangeDays;
  const productivityScore = Math.min(100, notesPerDay * 100);
  
  // Weighted average
  const total = Math.round(
    sleepScore * 0.20 +
    habitsScore * 0.25 +
    waterScore * 0.10 +
    stepsScore * 0.15 +
    moodScore * 0.15 +
    productivityScore * 0.15
  );
  
  return {
    total: Math.min(100, Math.max(0, total)),
    sleep: Math.round(sleepScore),
    habits: Math.round(habitsScore),
    water: Math.round(waterScore),
    steps: Math.round(stepsScore),
    mood: Math.round(moodScore),
    productivity: Math.round(productivityScore),
  };
}

// ========================================
// INSIGHT GENERATION
// ========================================

/**
 * DATA ENGINEERING: Deterministic Insight Generation
 * 
 * Uses rule-based templates to generate human-readable insights.
 * No ML required - pure threshold-based conditional logic.
 * 
 * Pattern:
 * IF metric > threshold THEN positive_template
 * ELSE IF metric < threshold THEN negative_template
 * ELSE neutral_template
 */
function generateInsights(
  sleepDelta: number,
  sleepAvg: number,
  habitDelta: number,
  habitCompletion: number,
  stepsDelta: number,
  stepsTotal: number,
  waterDelta: number,
  moodDelta: number,
  financeDelta: number,
  rangeDays: number
): GeneratedInsight[] {
  const insights: GeneratedInsight[] = [];
  
  // Sleep Insight
  if (sleepDelta > 10) {
    insights.push({
      id: 'sleep_up',
      icon: '😴',
      text: `Great job! You're sleeping ${Math.round(sleepDelta)}% more this week.`,
      type: 'positive',
      category: 'sleep',
    });
  } else if (sleepDelta < -10) {
    insights.push({
      id: 'sleep_down',
      icon: '⚠️',
      text: `Sleep dropped ${Math.abs(Math.round(sleepDelta))}% this week. Try a consistent bedtime.`,
      type: 'negative',
      category: 'sleep',
    });
  } else if (sleepAvg < 6) {
    insights.push({
      id: 'sleep_low',
      icon: '💤',
      text: `You're averaging only ${sleepAvg.toFixed(1)}h sleep. Aim for 7-8 hours.`,
      type: 'negative',
      category: 'sleep',
    });
  }
  
  // Habit Insight
  if (habitCompletion >= 80) {
    insights.push({
      id: 'habit_great',
      icon: '🏆',
      text: `Excellent! ${Math.round(habitCompletion)}% habit completion. You're crushing it!`,
      type: 'positive',
      category: 'habits',
    });
  } else if (habitDelta > 15) {
    insights.push({
      id: 'habit_up',
      icon: '📈',
      text: `Habit consistency improved by ${Math.round(habitDelta)}% this week!`,
      type: 'positive',
      category: 'habits',
    });
  } else if (habitCompletion < 40) {
    insights.push({
      id: 'habit_low',
      icon: '🎯',
      text: `Focus on 1-2 key habits. Small wins build momentum.`,
      type: 'neutral',
      category: 'habits',
    });
  }
  
  // Steps Insight
  const stepsPerDay = stepsTotal / rangeDays;
  if (stepsPerDay >= 10000) {
    insights.push({
      id: 'steps_goal',
      icon: '🏃',
      text: `You hit the 10K daily step goal! Average: ${Math.round(stepsPerDay).toLocaleString()}.`,
      type: 'positive',
      category: 'steps',
    });
  } else if (stepsDelta > 20) {
    insights.push({
      id: 'steps_up',
      icon: '👟',
      text: `Walking ${Math.round(stepsDelta)}% more this week. Great progress!`,
      type: 'positive',
      category: 'steps',
    });
  } else if (stepsPerDay < 5000) {
    insights.push({
      id: 'steps_low',
      icon: '🚶',
      text: `Try adding a 15-min walk. You're at ${Math.round(stepsPerDay).toLocaleString()} steps/day.`,
      type: 'neutral',
      category: 'steps',
    });
  }
  
  // Water Insight
  if (waterDelta > 15) {
    insights.push({
      id: 'water_up',
      icon: '💧',
      text: `Hydration improved ${Math.round(waterDelta)}%! Keep it up.`,
      type: 'positive',
      category: 'water',
    });
  } else if (waterDelta < -15) {
    insights.push({
      id: 'water_down',
      icon: '🥤',
      text: `Water intake dropped. Set hourly reminders to stay hydrated.`,
      type: 'negative',
      category: 'water',
    });
  }
  
  // Mood Insight
  if (moodDelta > 10) {
    insights.push({
      id: 'mood_up',
      icon: '😊',
      text: `Your mood improved ${Math.round(moodDelta)}% this week!`,
      type: 'positive',
      category: 'mood',
    });
  } else if (moodDelta < -15) {
    insights.push({
      id: 'mood_down',
      icon: '🧘',
      text: `Mood dipped this week. Consider journaling or meditation.`,
      type: 'neutral',
      category: 'mood',
    });
  }
  
  // Finance Insight
  if (financeDelta > 0) {
    insights.push({
      id: 'finance_up',
      icon: '💰',
      text: `Net balance improved! You saved more this week.`,
      type: 'positive',
      category: 'finance',
    });
  } else if (financeDelta < -20) {
    insights.push({
      id: 'finance_down',
      icon: '💸',
      text: `Spending increased ${Math.abs(Math.round(financeDelta))}%. Review your expenses.`,
      type: 'negative',
      category: 'finance',
    });
  }
  
  // Limit to top 5 insights
  return insights.slice(0, 5);
}

// ========================================
// MAIN ANALYTICS ENGINE
// ========================================

/**
 * DATA ENGINEERING: Main Aggregation Pipeline
 * 
 * This function implements the ETL pattern:
 * 1. EXTRACT: Query raw data from SQLite tables
 * 2. TRANSFORM: Aggregate, compute derived metrics, normalize
 * 3. LOAD: Package into dashboard-ready structure
 */
export async function buildAnalyticsDashboard(
  userId: string,
  rangeDays: number = 7
): Promise<AnalyticsDashboard> {
  const db = await getDatabase();
  
  // Build time ranges
  const currentRange = buildTimeRange(rangeDays, 0);
  const previousRange = buildTimeRange(rangeDays, rangeDays);
  const dateKeys = buildDateKeys(currentRange);
  const labels = buildLabels(currentRange);
  
  // ========================================
  // EXTRACT: Query all data in parallel
  // ========================================
  
  const [
    sleepCurrent,
    sleepPrevious,
    waterCurrent,
    waterPrevious,
    stepsCurrent,
    stepsPrevious,
    moodCurrent,
    moodPrevious,
    financeCurrent,
    financePrevious,
    notesCurrent,
    notesPrevious,
  ] = await Promise.all([
    // Sleep
    db.getAllAsync<{ timestamp: number; hours: number; quality: string }>(
      `SELECT timestamp, hours, quality FROM sleep_logs WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, currentRange.startMs, currentRange.endMs]
    ),
    db.getAllAsync<{ timestamp: number; hours: number }>(
      `SELECT timestamp, hours FROM sleep_logs WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, previousRange.startMs, previousRange.endMs]
    ),
    // Water
    db.getAllAsync<{ timestamp: number; amount: number }>(
      `SELECT timestamp, amount FROM water_logs WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, currentRange.startMs, currentRange.endMs]
    ),
    db.getAllAsync<{ amount: number }>(
      `SELECT amount FROM water_logs WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, previousRange.startMs, previousRange.endMs]
    ),
    // Steps
    db.getAllAsync<{ log_date: string; total_steps: number }>(
      `SELECT log_date, total_steps FROM steps_logs WHERE user_id = ? AND log_date BETWEEN ? AND ?`,
      [userId, currentRange.startKey, currentRange.endKey]
    ),
    db.getAllAsync<{ total_steps: number }>(
      `SELECT total_steps FROM steps_logs WHERE user_id = ? AND log_date BETWEEN ? AND ?`,
      [userId, previousRange.startKey, previousRange.endKey]
    ),
    // Mood
    db.getAllAsync<{ timestamp: number; mood: string }>(
      `SELECT timestamp, mood FROM mood_logs WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, currentRange.startMs, currentRange.endMs]
    ),
    db.getAllAsync<{ mood: string }>(
      `SELECT mood FROM mood_logs WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, previousRange.startMs, previousRange.endMs]
    ),
    // Finance
    db.getAllAsync<{ timestamp: number; transaction_type: string; amount: number; category: string }>(
      `SELECT timestamp, transaction_type, amount, category FROM financial_logs WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, currentRange.startMs, currentRange.endMs]
    ),
    db.getAllAsync<{ transaction_type: string; amount: number }>(
      `SELECT transaction_type, amount FROM financial_logs WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, previousRange.startMs, previousRange.endMs]
    ),
    // Notes
    db.getAllAsync<{ timestamp: number; tags: string }>(
      `SELECT timestamp, tags FROM daily_notes WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, currentRange.startMs, currentRange.endMs]
    ),
    db.getAllAsync<{ timestamp: number }>(
      `SELECT timestamp FROM daily_notes WHERE user_id = ? AND timestamp BETWEEN ? AND ?`,
      [userId, previousRange.startMs, previousRange.endMs]
    ),
  ]);
  
  // Get habits data
  const habits = await getHabits(userId);
  const habitLogsPromises = habits.map(h => 
    getHabitLogs(h.id, currentRange.startKey, currentRange.endKey)
  );
  const habitLogsPrevPromises = habits.map(h => 
    getHabitLogs(h.id, previousRange.startKey, previousRange.endKey)
  );
  const [habitLogsCurrent, habitLogsPrevious] = await Promise.all([
    Promise.all(habitLogsPromises),
    Promise.all(habitLogsPrevPromises),
  ]);
  
  // ========================================
  // TRANSFORM: Aggregate and compute metrics
  // ========================================
  
  // --- Sleep Aggregation ---
  const sleepDayMap = initDayMap(dateKeys);
  let sleepTotalCurrent = 0;
  for (const row of sleepCurrent) {
    const key = format(new Date(row.timestamp), 'yyyy-MM-dd');
    const hours = Number(row.hours) || 0;
    sleepDayMap[key] = (sleepDayMap[key] || 0) + hours;
    sleepTotalCurrent += hours;
  }
  const sleepTotalPrevious = sleepPrevious.reduce((sum, r) => sum + (Number(r.hours) || 0), 0);
  const sleepAvgCurrent = sleepCurrent.length > 0 ? sleepTotalCurrent / sleepCurrent.length : 0;
  const sleepAvgPrevious = sleepPrevious.length > 0 ? sleepTotalPrevious / sleepPrevious.length : 0;
  const sleepDelta = calculateDelta(sleepAvgCurrent, sleepAvgPrevious);
  
  // --- Water Aggregation ---
  const waterDayMap = initDayMap(dateKeys);
  let waterTotalCurrent = 0;
  for (const row of waterCurrent) {
    const key = format(new Date(row.timestamp), 'yyyy-MM-dd');
    const amount = Number(row.amount) || 0;
    waterDayMap[key] = (waterDayMap[key] || 0) + amount;
    waterTotalCurrent += amount;
  }
  const waterTotalPrevious = waterPrevious.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const waterDelta = calculateDelta(waterTotalCurrent, waterTotalPrevious);
  
  // --- Steps Aggregation ---
  const stepsDayMap = initDayMap(dateKeys);
  let stepsTotalCurrent = 0;
  for (const row of stepsCurrent) {
    const steps = Number(row.total_steps) || 0;
    stepsDayMap[row.log_date] = steps;
    stepsTotalCurrent += steps;
  }
  const stepsTotalPrevious = stepsPrevious.reduce((sum, r) => sum + (Number(r.total_steps) || 0), 0);
  const stepsDelta = calculateDelta(stepsTotalCurrent, stepsTotalPrevious);
  
  // --- Mood Aggregation ---
  const moodDayMap = initDayMap(dateKeys);
  const moodCounts: Record<string, number> = {};
  let moodScoreCurrent = 0;
  for (const row of moodCurrent) {
    const key = format(new Date(row.timestamp), 'yyyy-MM-dd');
    const moodKey = (row.mood || 'neutral').toLowerCase();
    const config = MOOD_CONFIG[moodKey] || MOOD_CONFIG.neutral;
    moodDayMap[key] = (moodDayMap[key] || 0) + config.score;
    moodCounts[moodKey] = (moodCounts[moodKey] || 0) + 1;
    moodScoreCurrent += config.score;
  }
  const moodAvgCurrent = moodCurrent.length > 0 ? moodScoreCurrent / moodCurrent.length : 0;
  const moodScorePrevious = moodPrevious.reduce((sum, r) => {
    const config = MOOD_CONFIG[(r.mood || 'neutral').toLowerCase()] || MOOD_CONFIG.neutral;
    return sum + config.score;
  }, 0);
  const moodAvgPrevious = moodPrevious.length > 0 ? moodScorePrevious / moodPrevious.length : 0;
  const moodDelta = calculateDelta(moodAvgCurrent, moodAvgPrevious);
  
  // Mood Distribution
  const totalMoods = moodCurrent.length || 1;
  const moodDistribution: MoodDistribution[] = Object.entries(moodCounts)
    .map(([mood, count]) => {
      const config = MOOD_CONFIG[mood] || MOOD_CONFIG.neutral;
      return {
        mood,
        emoji: config.emoji,
        count,
        percent: Math.round((count / totalMoods) * 100),
        color: config.color,
      };
    })
    .sort((a, b) => b.count - a.count);
  
  // --- Finance Aggregation ---
  const incomeDayMap = initDayMap(dateKeys);
  const expenseDayMap = initDayMap(dateKeys);
  let incomeCurrent = 0;
  let expenseCurrent = 0;
  for (const row of financeCurrent) {
    const key = format(new Date(row.timestamp), 'yyyy-MM-dd');
    const amount = Number(row.amount) || 0;
    if (row.transaction_type?.toLowerCase() === 'income') {
      incomeDayMap[key] = (incomeDayMap[key] || 0) + amount;
      incomeCurrent += amount;
    } else {
      expenseDayMap[key] = (expenseDayMap[key] || 0) + amount;
      expenseCurrent += amount;
    }
  }
  let incomePrevious = 0;
  let expensePrevious = 0;
  for (const row of financePrevious) {
    const amount = Number(row.amount) || 0;
    if (row.transaction_type?.toLowerCase() === 'income') {
      incomePrevious += amount;
    } else {
      expensePrevious += amount;
    }
  }
  const netCurrent = incomeCurrent - expenseCurrent;
  const netPrevious = incomePrevious - expensePrevious;
  const financeDelta = calculateDelta(netCurrent, netPrevious);
  
  // --- Notes/Journal Aggregation ---
  const notesDayMap = initDayMap(dateKeys);
  const tagCounts: Record<string, number> = {};
  for (const row of notesCurrent) {
    const key = format(new Date(row.timestamp), 'yyyy-MM-dd');
    notesDayMap[key] = (notesDayMap[key] || 0) + 1;
    try {
      const tags = JSON.parse(row.tags || '[]');
      if (Array.isArray(tags)) {
        for (const tag of tags) {
          if (typeof tag === 'string' && tag.trim()) {
            tagCounts[tag.trim()] = (tagCounts[tag.trim()] || 0) + 1;
          }
        }
      }
    } catch {}
  }
  const notesActiveDays = Object.values(notesDayMap).filter(v => v > 0).length;
  const topTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([tag, count]) => ({ tag, count }));
  
  // --- Habit Aggregation ---
  const habitCategoryMap: Record<string, { total: number; count: number }> = {};
  let habitCompletionCurrent = 0;
  let habitCompletionPrevious = 0;
  let maxStreak = 0;
  
  for (let i = 0; i < habits.length; i++) {
    const habit = habits[i];
    const currentLogs = habitLogsCurrent[i] || [];
    const previousLogs = habitLogsPrevious[i] || [];
    
    const category = habit.category || 'General';
    if (!habitCategoryMap[category]) {
      habitCategoryMap[category] = { total: 0, count: 0 };
    }
    
    const rule = {
      frequency_type: habit.frequency_type as FrequencyType,
      frequency_data: JSON.parse(habit.frequency_data || '{}') as HabitFrequencyData,
    };
    
    const currentMetrics = calculateHabitMetrics({
      rule,
      completedDates: currentLogs.map(l => l.completed_date),
      createdAt: habit.created_at,
      referenceDate: new Date(currentRange.endMs),
      lookbackDays: rangeDays,
    });
    
    const previousMetrics = calculateHabitMetrics({
      rule,
      completedDates: previousLogs.map(l => l.completed_date),
      createdAt: habit.created_at,
      referenceDate: new Date(previousRange.endMs),
      lookbackDays: rangeDays,
    });
    
    habitCompletionCurrent += currentMetrics.completionScore;
    habitCompletionPrevious += previousMetrics.completionScore;
    habitCategoryMap[category].total += currentMetrics.completionScore;
    habitCategoryMap[category].count += 1;
    
    if (currentMetrics.currentStreak > maxStreak) {
      maxStreak = currentMetrics.currentStreak;
    }
  }
  
  const avgHabitCurrent = habits.length > 0 ? habitCompletionCurrent / habits.length : 0;
  const avgHabitPrevious = habits.length > 0 ? habitCompletionPrevious / habits.length : 0;
  const habitDelta = calculateDelta(avgHabitCurrent, avgHabitPrevious);
  
  const habitCategories: HabitCategoryPerformance[] = Object.entries(habitCategoryMap)
    .map(([category, data], index) => ({
      category,
      completion: data.count > 0 ? Math.round(data.total / data.count) : 0,
      habitCount: data.count,
      color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
    }))
    .sort((a, b) => b.completion - a.completion);
  
  // ========================================
  // COMPUTE: Derived Metrics
  // ========================================
  
  // Life Score
  const lifeScore = calculateLifeScore(
    sleepAvgCurrent,
    avgHabitCurrent,
    waterTotalCurrent,
    stepsTotalCurrent,
    moodAvgCurrent,
    notesCurrent.length,
    rangeDays
  );
  
  // Previous week life score for comparison
  const lifeScorePrevious = calculateLifeScore(
    sleepAvgPrevious,
    avgHabitPrevious,
    waterTotalPrevious,
    stepsTotalPrevious,
    moodAvgPrevious,
    notesPrevious.length,
    rangeDays
  );
  const weeklyProgress = lifeScore.total - lifeScorePrevious.total;
  
  // ========================================
  // BUILD: KPI Cards
  // ========================================
  
  const kpiCards: KPICard[] = [
    {
      id: 'sleep',
      title: 'Sleep',
      value: sleepAvgCurrent.toFixed(1),
      numericValue: sleepAvgCurrent,
      unit: 'h',
      icon: '😴',
      color: '#3B82F6',
      sparkline: dateKeys.map(k => sleepDayMap[k] || 0),
      delta: sleepDelta,
      deltaLabel: formatDelta(sleepDelta, '%'),
      direction: getDirection(sleepDelta),
    },
    {
      id: 'habits',
      title: 'Habits',
      value: Math.round(avgHabitCurrent).toString(),
      numericValue: avgHabitCurrent,
      unit: '%',
      icon: '🎯',
      color: '#8B5CF6',
      sparkline: [], // Habits don't have daily sparkline
      delta: habitDelta,
      deltaLabel: formatDelta(habitDelta, '%'),
      direction: getDirection(habitDelta),
    },
    {
      id: 'water',
      title: 'Hydration',
      value: (waterTotalCurrent / 1000).toFixed(1),
      numericValue: waterTotalCurrent,
      unit: 'L',
      icon: '💧',
      color: '#06B6D4',
      sparkline: dateKeys.map(k => waterDayMap[k] || 0),
      delta: waterDelta,
      deltaLabel: formatDelta(waterDelta, '%'),
      direction: getDirection(waterDelta),
    },
    {
      id: 'steps',
      title: 'Steps',
      value: Math.round(stepsTotalCurrent / rangeDays).toLocaleString(),
      numericValue: stepsTotalCurrent / rangeDays,
      unit: '/day',
      icon: '👟',
      color: '#10B981',
      sparkline: dateKeys.map(k => stepsDayMap[k] || 0),
      delta: stepsDelta,
      deltaLabel: formatDelta(stepsDelta, '%'),
      direction: getDirection(stepsDelta),
    },
    {
      id: 'mood',
      title: 'Mood',
      value: Math.round(moodAvgCurrent).toString(),
      numericValue: moodAvgCurrent,
      unit: '/100',
      icon: '😊',
      color: '#FBBF24',
      sparkline: dateKeys.map(k => moodDayMap[k] || 0),
      delta: moodDelta,
      deltaLabel: formatDelta(moodDelta, '%'),
      direction: getDirection(moodDelta),
    },
    {
      id: 'finance',
      title: 'Balance',
      value: `₹${Math.abs(netCurrent).toLocaleString('en-IN')}`,
      numericValue: netCurrent,
      unit: netCurrent >= 0 ? '+' : '-',
      icon: '💰',
      color: '#F59E0B',
      sparkline: dateKeys.map(k => (incomeDayMap[k] || 0) - (expenseDayMap[k] || 0)),
      delta: financeDelta,
      deltaLabel: formatDelta(financeDelta, '%'),
      direction: getDirection(financeDelta),
    },
  ];
  
  // ========================================
  // BUILD: Chart Series
  // ========================================
  
  const sleepTrend: ChartSeries = {
    labels,
    values: dateKeys.map(k => sleepDayMap[k] || 0),
    color: '#3B82F6',
  };
  
  const stepsTrend: ChartSeries = {
    labels,
    values: dateKeys.map(k => stepsDayMap[k] || 0),
    color: '#10B981',
  };
  
  const waterTrend: ChartSeries = {
    labels,
    values: dateKeys.map(k => waterDayMap[k] || 0),
    color: '#06B6D4',
  };
  
  const moodTrend: ChartSeries = {
    labels,
    values: dateKeys.map(k => moodDayMap[k] || 0),
    color: '#FBBF24',
  };
  
  // ========================================
  // GENERATE: Insights
  // ========================================
  
  const insights = generateInsights(
    sleepDelta,
    sleepAvgCurrent,
    habitDelta,
    avgHabitCurrent,
    stepsDelta,
    stepsTotalCurrent,
    waterDelta,
    moodDelta,
    financeDelta,
    rangeDays
  );
  
  // ========================================
  // COUNT: Total entries and active days
  // ========================================
  
  const allActiveDays = new Set([
    ...Object.entries(sleepDayMap).filter(([_, v]) => v > 0).map(([k]) => k),
    ...Object.entries(waterDayMap).filter(([_, v]) => v > 0).map(([k]) => k),
    ...Object.entries(stepsDayMap).filter(([_, v]) => v > 0).map(([k]) => k),
    ...Object.entries(moodDayMap).filter(([_, v]) => v > 0).map(([k]) => k),
    ...Object.entries(notesDayMap).filter(([_, v]) => v > 0).map(([k]) => k),
  ]);
  
  const totalEntries = 
    sleepCurrent.length + 
    waterCurrent.length + 
    stepsCurrent.length + 
    moodCurrent.length + 
    financeCurrent.length + 
    notesCurrent.length;
  
  // ========================================
  // RETURN: Complete Dashboard
  // ========================================
  
  return {
    generatedAt: new Date().toISOString(),
    rangeDays,
    userId,
    
    lifeScore,
    weeklyProgress,
    streakDays: maxStreak,
    
    kpiCards,
    
    sleepTrend,
    stepsTrend,
    waterTrend,
    moodTrend,
    
    moodDistribution,
    habitCategories,
    financeSummary: {
      income: incomeCurrent,
      expense: expenseCurrent,
      net: netCurrent,
      incomeTrend: dateKeys.map(k => incomeDayMap[k] || 0),
      expenseTrend: dateKeys.map(k => expenseDayMap[k] || 0),
    },
    journalInsights: {
      totalNotes: notesCurrent.length,
      activeDays: notesActiveDays,
      avgNotesPerDay: rangeDays > 0 ? notesCurrent.length / rangeDays : 0,
      topTags,
      activityHeatmap: dateKeys.map(k => notesDayMap[k] || 0),
    },
    
    insights,
    
    totalEntries,
    activeDays: allActiveDays.size,
  };
}
