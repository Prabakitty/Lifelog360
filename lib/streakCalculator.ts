import { addDays, format, isAfter, max, min, subDays } from 'date-fns';

import {
    type FrequencyRule,
    getPeriodBounds,
    getPeriodsInRange,
    getScheduledDatesInRange,
} from '@/lib/frequencyEngine';

export type HabitMetrics = {
  currentStreak: number;
  bestStreak: number;
  completionScore: number;
  totalCompletions: number;
  completedInRange: number;
  scheduledInRange: number;
};

const toIso = (date: Date) => format(date, 'yyyy-MM-dd');

function getCurrentStreakScheduled(rule: FrequencyRule, completedSet: Set<string>, referenceDate: Date): number {
  const startRange = subDays(referenceDate, 400);
  const scheduled = getScheduledDatesInRange(rule, startRange, referenceDate);
  if (scheduled.length === 0) return 0;

  let streak = 0;
  for (let index = scheduled.length - 1; index >= 0; index -= 1) {
    const key = scheduled[index];
    if (!completedSet.has(key)) {
      break;
    }
    streak += 1;
  }

  return streak;
}

function getBestStreakScheduled(rule: FrequencyRule, completedSet: Set<string>, startDate: Date, endDate: Date): number {
  const scheduled = getScheduledDatesInRange(rule, startDate, endDate);

  let best = 0;
  let run = 0;

  for (const dateKey of scheduled) {
    if (completedSet.has(dateKey)) {
      run += 1;
      best = Math.max(best, run);
    } else {
      run = 0;
    }
  }

  return best;
}

function getPeriodMetrics(rule: FrequencyRule, completedSet: Set<string>, startDate: Date, endDate: Date): HabitMetrics {
  const period = rule.frequency_data?.period ?? 'week';
  const target = Math.max(1, Number(rule.frequency_data?.daysPerPeriod ?? 1));
  const periods = getPeriodsInRange(startDate, endDate, period);

  let currentStreak = 0;
  let bestStreak = 0;
  let rolling = 0;
  let completedInRange = 0;
  let scheduledInRange = periods.length * target;

  for (const item of periods) {
    const periodCompletions = Array.from(completedSet).filter((value) => value >= toIso(item.start) && value <= toIso(item.end)).length;
    completedInRange += periodCompletions;

    if (periodCompletions >= target) {
      rolling += 1;
      bestStreak = Math.max(bestStreak, rolling);
    } else {
      rolling = 0;
    }
  }

  if (periods.length > 0) {
    for (let i = periods.length - 1; i >= 0; i -= 1) {
      const current = periods[i];
      const count = Array.from(completedSet).filter((value) => value >= toIso(current.start) && value <= toIso(current.end)).length;
      if (count >= target) {
        currentStreak += 1;
      } else {
        break;
      }
    }
  }

  const completionScore = scheduledInRange <= 0 ? 0 : Math.min(100, Math.round((completedInRange / scheduledInRange) * 100));

  return {
    currentStreak,
    bestStreak,
    completionScore,
    totalCompletions: completedSet.size,
    completedInRange,
    scheduledInRange,
  };
}

export function calculateHabitMetrics(params: {
  rule: FrequencyRule;
  completedDates: string[];
  createdAt: string;
  referenceDate?: Date;
  lookbackDays?: number;
}): HabitMetrics {
  const { rule, completedDates, createdAt, referenceDate = new Date(), lookbackDays = 90 } = params;

  const completedSet = new Set(completedDates);

  const normalizedStart = max([new Date(createdAt), subDays(referenceDate, lookbackDays)]);
  const normalizedEnd = min([referenceDate, new Date()]);

  if (isAfter(normalizedStart, normalizedEnd)) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      completionScore: 0,
      totalCompletions: completedSet.size,
      completedInRange: 0,
      scheduledInRange: 0,
    };
  }

  if (rule.frequency_type === 'some_days_per_period') {
    return getPeriodMetrics(rule, completedSet, normalizedStart, normalizedEnd);
  }

  const scheduledDates = getScheduledDatesInRange(rule, normalizedStart, normalizedEnd);
  const completedInRange = scheduledDates.filter((key) => completedSet.has(key)).length;
  const scheduledInRange = scheduledDates.length;

  const completionScore = scheduledInRange <= 0 ? 0 : Math.round((completedInRange / scheduledInRange) * 100);

  const allStart = new Date(createdAt);
  const bestStreak = getBestStreakScheduled(rule, completedSet, allStart, normalizedEnd);
  const currentStreak = getCurrentStreakScheduled(rule, completedSet, normalizedEnd);

  return {
    currentStreak,
    bestStreak,
    completionScore,
    totalCompletions: completedSet.size,
    completedInRange,
    scheduledInRange,
  };
}

export function getMissedLastTwoRequiredDays(rule: FrequencyRule, completedDates: string[], referenceDate: Date): boolean {
  if (rule.frequency_type === 'some_days_per_period') {
    const period = rule.frequency_data?.period ?? 'week';
    const target = Math.max(1, Number(rule.frequency_data?.daysPerPeriod ?? 1));
    const currentPeriod = getPeriodBounds(referenceDate, period);
    const previousPeriod = getPeriodBounds(addDays(currentPeriod.start, -1), period);
    const completedSet = new Set(completedDates);

    const currentCount = Array.from(completedSet).filter((v) => v >= toIso(currentPeriod.start) && v <= toIso(currentPeriod.end)).length;
    const previousCount = Array.from(completedSet).filter((v) => v >= toIso(previousPeriod.start) && v <= toIso(previousPeriod.end)).length;
    return currentCount < target && previousCount < target;
  }

  const scheduled = getScheduledDatesInRange(rule, subDays(referenceDate, 20), referenceDate).reverse();
  const completedSet = new Set(completedDates);
  const lastTwo = scheduled.filter((date) => date < toIso(referenceDate)).slice(0, 2);

  if (lastTwo.length < 2) return false;
  return lastTwo.every((value) => !completedSet.has(value));
}
