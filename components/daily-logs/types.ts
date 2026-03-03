import type { DailyLog, LogImage } from '@/store/daily-logs-slice';

export type DailyLogFormValues = {
  title: string;
  content: string;
  mood_emoji: string | null;
  tags: string[];
  images: LogImage[];
};

export type DailyLogsTheme = {
  screenBg: string;
  cardBg: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  chipBg: string;
  danger: string;
};

export const MOOD_OPTIONS = ['😊', '😢', '😡', '😴', '🤩', '😌', '🤔', '😰', '🥳', '😎'];
export const TAG_OPTIONS = ['Work', 'Personal', 'Health', 'Finance', 'Goals', 'Travel'];
export const MAX_IMAGES_PER_LOG = 5;

export function getMoodColor(emoji: string | null): string {
  switch (emoji) {
    case '😊':
    case '🤩':
    case '🥳':
      return '#22C55E';
    case '😌':
    case '😎':
      return '#14B8A6';
    case '😢':
    case '😰':
      return '#3B82F6';
    case '😡':
      return '#EF4444';
    case '😴':
      return '#A855F7';
    default:
      return '#64748B';
  }
}

export function buildTheme(isDark: boolean): DailyLogsTheme {
  if (isDark) {
    return {
      screenBg: '#0F1115',
      cardBg: '#1A1D24',
      border: '#2A2F3A',
      textPrimary: '#F3F5F7',
      textSecondary: '#9CA3AF',
      accent: '#3B82F6',
      chipBg: '#111827',
      danger: '#EF4444',
    };
  }

  return {
    screenBg: '#F6F7FB',
    cardBg: '#FFFFFF',
    border: '#E5E7EB',
    textPrimary: '#111827',
    textSecondary: '#6B7280',
    accent: '#2563EB',
    chipBg: '#EEF2FF',
    danger: '#DC2626',
  };
}

export function groupLogsByDate(logs: DailyLog[]): Record<string, DailyLog[]> {
  return logs.reduce<Record<string, DailyLog[]>>((acc, log) => {
    const key = new Date(log.timestamp).toDateString();
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(log);
    return acc;
  }, {});
}
