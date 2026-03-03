import { addDays, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from 'date-fns';

export type FrequencyType =
  | 'everyday'
  | 'specific_weekdays'
  | 'specific_month_days'
  | 'some_days_per_period';

export type HabitFrequencyData = {
  weekdays?: number[];
  monthDays?: number[];
  daysPerPeriod?: number;
  period?: 'week' | 'month';
};

export type FrequencyRule = {
  frequency_type: FrequencyType;
  frequency_data: HabitFrequencyData | null;
};

const toIsoDate = (date: Date) => format(date, 'yyyy-MM-dd');

export function normalizeWeekday(date: Date): number {
  const day = date.getDay();
  return day === 0 ? 7 : day;
}

export function getPeriodBounds(date: Date, period: 'week' | 'month') {
  if (period === 'month') {
    return {
      start: startOfMonth(date),
      end: endOfMonth(date),
      key: format(date, 'yyyy-MM'),
    };
  }

  const start = startOfWeek(date, { weekStartsOn: 1 });
  const end = endOfWeek(date, { weekStartsOn: 1 });
  return {
    start,
    end,
    key: `${format(start, 'yyyy-MM-dd')}__${format(end, 'yyyy-MM-dd')}`,
  };
}

export function isHabitScheduledOnDate(rule: FrequencyRule, date: Date): boolean {
  const data = rule.frequency_data ?? {};

  switch (rule.frequency_type) {
    case 'everyday':
      return true;
    case 'specific_weekdays':
      return (data.weekdays ?? []).includes(normalizeWeekday(date));
    case 'specific_month_days':
      return (data.monthDays ?? []).includes(date.getDate());
    case 'some_days_per_period':
      return true;
    default:
      return false;
  }
}

export function getScheduledDatesInRange(rule: FrequencyRule, start: Date, end: Date): string[] {
  const dates: string[] = [];

  let cursor = new Date(start);
  cursor.setHours(0, 0, 0, 0);

  const targetEnd = new Date(end);
  targetEnd.setHours(0, 0, 0, 0);

  while (cursor <= targetEnd) {
    if (isHabitScheduledOnDate(rule, cursor)) {
      dates.push(toIsoDate(cursor));
    }
    cursor = addDays(cursor, 1);
  }

  return dates;
}

export function getPeriodKeyForDate(date: Date, period: 'week' | 'month'): string {
  return getPeriodBounds(date, period).key;
}

export function getPeriodsInRange(start: Date, end: Date, period: 'week' | 'month'): Array<{ start: Date; end: Date; key: string }> {
  const result: Array<{ start: Date; end: Date; key: string }> = [];

  let cursor = new Date(start);
  cursor.setHours(0, 0, 0, 0);

  while (cursor <= end) {
    const bounds = getPeriodBounds(cursor, period);
    result.push(bounds);
    cursor = addDays(bounds.end, 1);
  }

  return result;
}

export function getReminderHourMinute(reminderTime: string | null): { hour: number; minute: number } | null {
  if (!reminderTime) return null;

  const [hourRaw, minuteRaw] = reminderTime.split(':');
  const hour = Number(hourRaw);
  const minute = Number(minuteRaw);

  if (Number.isNaN(hour) || Number.isNaN(minute)) {
    return null;
  }

  return { hour, minute };
}
