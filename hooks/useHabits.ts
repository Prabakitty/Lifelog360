import { format, startOfMonth, startOfWeek, subDays } from 'date-fns';
import { NativeModulesProxy } from 'expo-modules-core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
    getReminderHourMinute,
    isHabitScheduledOnDate,
    type FrequencyType,
    type HabitFrequencyData,
} from '@/lib/frequencyEngine';
import { calculateHabitMetrics, getMissedLastTwoRequiredDays, type HabitMetrics } from '@/lib/streakCalculator';
import { getHybridSession } from '@/src/services/hybridAuthService';
import {
    createHabit as createHabitLocal,
    getHabitLogs as getHabitLogsLocal,
    getHabits as getHabitsLocal,
    toggleHabitLog
} from '@/src/services/localHabitService';

// Re-export HabitMetrics for components
export type { HabitMetrics };

export type Habit = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  color: string | null;
  icon: string | null;
  category: string | null;
  frequency_type: FrequencyType;
  frequency_data: HabitFrequencyData;
  reminder_time: string | null;
  show_streaks: boolean;
  created_at: string;
};

export type HabitLog = {
  id: string;
  habit_id: string;
  completed_date: string;
  note: string | null;
  created_at: string;
};

export type HabitAchievement = {
  id: string;
  habit_id: string;
  type: '7_day' | '30_day' | '100_complete';
  achieved_at: string;
};

export type HabitCreateInput = {
  title: string;
  description?: string;
  color?: string;
  icon?: string;
  category?: string;
  frequency_type: FrequencyType;
  frequency_data: HabitFrequencyData;
  reminder_time?: string | null;
  show_streaks: boolean;
};

const PAGE_SIZE = 12;

const toDateKey = (date: Date) => format(date, 'yyyy-MM-dd');

const motivationalMessages = [
  'Strong consistency today. Keep this momentum going 🔥',
  'One more check-in complete. You are building discipline 💪',
  'Small daily wins create big long-term results ✨',
  'Great job. Your future self will thank you 🙌',
];

type NotificationsModule = typeof import('expo-notifications');

let notificationsModulePromise: Promise<NotificationsModule | null> | null = null;

async function getNotificationsModule(): Promise<NotificationsModule | null> {
  if (!NativeModulesProxy?.ExpoPushTokenManager) {
    return null;
  }

  if (!notificationsModulePromise) {
    notificationsModulePromise = import('expo-notifications').catch(() => null);
  }

  return notificationsModulePromise;
}

function hasNotificationApis(module: NotificationsModule | null): module is NotificationsModule {
  return Boolean(
    module &&
      typeof module.setNotificationHandler === 'function' &&
      typeof module.getPermissionsAsync === 'function' &&
      typeof module.requestPermissionsAsync === 'function' &&
      typeof module.scheduleNotificationAsync === 'function' &&
      typeof module.cancelScheduledNotificationAsync === 'function'
  );
}

// Helper function to convert local habit to UI format
function localHabitToHabit(local: { 
  id: string; 
  user_id: string; 
  title: string; 
  description: string | null; 
  color: string | null; 
  icon: string | null; 
  category: string | null; 
  frequency_type: string; 
  frequency_data: string; 
  reminder_time: string | null; 
  show_streaks: number; 
  created_at: string;
}): Habit {
  return {
    id: local.id,
    user_id: local.user_id,
    title: local.title,
    description: local.description,
    color: local.color,
    icon: local.icon,
    category: local.category,
    frequency_type: local.frequency_type as FrequencyType,
    frequency_data: JSON.parse(local.frequency_data || '{}') as HabitFrequencyData,
    reminder_time: local.reminder_time,
    show_streaks: local.show_streaks === 1,
    created_at: local.created_at,
  };
}

export function useHabits() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logsByHabit, setLogsByHabit] = useState<Record<string, HabitLog[]>>({});
  const [achievementsByHabit, setAchievementsByHabit] = useState<Record<string, HabitAchievement[]>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [motivationMessage, setMotivationMessage] = useState<string | null>(null);

  const habitsRef = useRef<Habit[]>([]);
  const offsetRef = useRef(0);
  const reminderIdsRef = useRef<Record<string, string>>({});
  const lastNudgeDateRef = useRef<string | null>(null);
  const notificationHandlerConfiguredRef = useRef(false);
  const notificationUnavailableRef = useRef(false);

  useEffect(() => {
    habitsRef.current = habits;
  }, [habits]);

  const ensureNotificationHandler = useCallback(async () => {
    if (notificationUnavailableRef.current) {
      return;
    }

    if (notificationHandlerConfiguredRef.current) {
      return;
    }

    const Notifications = await getNotificationsModule();
    if (!hasNotificationApis(Notifications)) {
      notificationUnavailableRef.current = true;
      return;
    }

    try {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: false,
          shouldSetBadge: false,
        }),
      });

      notificationHandlerConfiguredRef.current = true;
    } catch {
      notificationUnavailableRef.current = true;
    }
  }, []);

  const metricsByHabit = useMemo<Record<string, HabitMetrics>>(() => {
    const map: Record<string, HabitMetrics> = {};

    for (const habit of habits) {
      const logs = logsByHabit[habit.id] ?? [];
      map[habit.id] = calculateHabitMetrics({
        rule: {
          frequency_type: habit.frequency_type,
          frequency_data: habit.frequency_data,
        },
        completedDates: logs.map((log) => log.completed_date),
        createdAt: habit.created_at,
      });
    }

    return map;
  }, [habits, logsByHabit]);

  const withUser = useCallback(async () => {
    const session = await getHybridSession();
    return session?.user ?? null;
  }, []);

  const refreshLogsAndAchievements = useCallback(async (habitIds: string[]) => {
    if (habitIds.length === 0) {
      setLogsByHabit({});
      setAchievementsByHabit({});
      return;
    }

    const since = format(subDays(new Date(), 220), 'yyyy-MM-dd');

    // Load logs from local SQLite for each habit
    const grouped: Record<string, HabitLog[]> = {};
    for (const habitId of habitIds) {
      const localLogs = await getHabitLogsLocal(habitId, since);
      grouped[habitId] = localLogs.map(log => ({
        id: log.id,
        habit_id: log.habit_id,
        completed_date: log.completed_date,
        note: log.note,
        created_at: log.created_at,
      }));
    }
    setLogsByHabit(grouped);

    // Achievements are loaded from local database too
    // For now, we'll keep achievements empty since they're calculated from streaks
    setAchievementsByHabit({});
  }, []);

  const loadHabits = useCallback(
    async (options?: { reset?: boolean }) => {
      const reset = options?.reset ?? false;
      if (reset) {
        setIsLoading(true);
      } else {
        setIsLoadingMore(true);
      }

      try {
        const user = await withUser();
        if (!user) return;

        // Load habits from local SQLite database
        const localHabits = await getHabitsLocal(user.id);
        const nextItems = localHabits.map(localHabitToHabit);
        const unique = Array.from(new Map(nextItems.map((habit) => [habit.id, habit])).values());

        setHabits(unique);
        setHasMore(false); // Local data doesn't need pagination

        await refreshLogsAndAchievements(unique.map((habit) => habit.id));
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [refreshLogsAndAchievements, withUser]
  );

  const unlockAchievements = useCallback(
    async (habit: Habit, completedDates: string[]) => {
      const currentMetrics = calculateHabitMetrics({
        rule: {
          frequency_type: habit.frequency_type,
          frequency_data: habit.frequency_data,
        },
        completedDates,
        createdAt: habit.created_at,
      });

      const existingTypes = new Set((achievementsByHabit[habit.id] ?? []).map((item) => item.type));
      const pending: HabitAchievement['type'][] = [];

      if (currentMetrics.bestStreak >= 7 && !existingTypes.has('7_day')) pending.push('7_day');
      if (currentMetrics.bestStreak >= 30 && !existingTypes.has('30_day')) pending.push('30_day');
      if (currentMetrics.totalCompletions >= 100 && !existingTypes.has('100_complete')) pending.push('100_complete');

      if (pending.length === 0) return;

      // Achievements are now tracked locally - metrics are calculated from logs
      console.log('[useHabits] Achievement unlocked:', pending);
    },
    [achievementsByHabit]
  );

  const completeHabit = useCallback(
    async (habit: Habit, date: Date, note?: string | null) => {
      const dateKey = toDateKey(date);

      // Use local SQLite service to toggle habit completion
      await toggleHabitLog(habit.id, dateKey, note);

      const existing = logsByHabit[habit.id] ?? [];
      const nextDates = Array.from(new Set([...existing.map((item) => item.completed_date), dateKey]));
      await unlockAchievements(habit, nextDates);

      setMotivationMessage(motivationalMessages[Math.floor(Math.random() * motivationalMessages.length)]);
      setTimeout(() => setMotivationMessage(null), 2200);

      await loadHabits({ reset: true });
    },
    [loadHabits, logsByHabit, unlockAchievements]
  );

  const undoHabitCompletion = useCallback(
    async (habitId: string, date: Date) => {
      const dateKey = toDateKey(date);
      // toggleHabitLog will delete if exists
      await toggleHabitLog(habitId, dateKey);
      await loadHabits({ reset: true });
    },
    [loadHabits]
  );

  const addNoteToCompletion = useCallback(
    async (habit: Habit, date: Date, note: string) => {
      const dateKey = toDateKey(date);
      // Use local SQLite service - toggleHabitLog with note will update existing or create new
      await toggleHabitLog(habit.id, dateKey, note);
      // Toggle again to ensure it's marked as complete (if it was uncompleted)
      await toggleHabitLog(habit.id, dateKey, note);
      await loadHabits({ reset: true });
    },
    [loadHabits]
  );

  const createHabit = useCallback(
    async (input: HabitCreateInput) => {
      const user = await withUser();
      if (!user) return;

      // Use local SQLite service to create habit
      await createHabitLocal({
        user_id: user.id,
        title: input.title,
        description: input.description ?? null,
        color: input.color ?? '#22C55E',
        icon: input.icon ?? 'checkmark-circle',
        category: input.category ?? 'General',
        frequency_type: input.frequency_type,
        frequency_data: input.frequency_data,
        reminder_time: input.reminder_time ?? null,
        show_streaks: input.show_streaks,
      });

      await loadHabits({ reset: true });
    },
    [loadHabits, withUser]
  );

  const weeklyCompletionPercent = useCallback(
    (date: Date) => {
      if (habits.length === 0) return 0;

      const weekStart = startOfWeek(date, { weekStartsOn: 1 });
      let scheduled = 0;
      let completed = 0;

      for (const habit of habits) {
        const habitLogs = new Set((logsByHabit[habit.id] ?? []).map((item) => item.completed_date));

        for (let i = 0; i < 7; i += 1) {
          const current = new Date(weekStart);
          current.setDate(weekStart.getDate() + i);
          if (isHabitScheduledOnDate({ frequency_type: habit.frequency_type, frequency_data: habit.frequency_data }, current)) {
            scheduled += 1;
            if (habitLogs.has(toDateKey(current))) {
              completed += 1;
            }
          }
        }
      }

      return scheduled === 0 ? 0 : Math.round((completed / scheduled) * 100);
    },
    [habits, logsByHabit]
  );

  const monthlyCompletionPercent = useCallback(
    (date: Date) => {
      if (habits.length === 0) return 0;

      const monthStart = startOfMonth(date);
      const days = date.getDate();
      let scheduled = 0;
      let completed = 0;

      for (const habit of habits) {
        const habitLogs = new Set((logsByHabit[habit.id] ?? []).map((item) => item.completed_date));

        for (let i = 0; i < days; i += 1) {
          const current = new Date(monthStart);
          current.setDate(monthStart.getDate() + i);
          if (isHabitScheduledOnDate({ frequency_type: habit.frequency_type, frequency_data: habit.frequency_data }, current)) {
            scheduled += 1;
            if (habitLogs.has(toDateKey(current))) {
              completed += 1;
            }
          }
        }
      }

      return scheduled === 0 ? 0 : Math.round((completed / scheduled) * 100);
    },
    [habits, logsByHabit]
  );

  const ensureNotifications = useCallback(async () => {
    if (notificationUnavailableRef.current) {
      return false;
    }

    const Notifications = await getNotificationsModule();
    if (!hasNotificationApis(Notifications)) {
      notificationUnavailableRef.current = true;
      return false;
    }

    await ensureNotificationHandler();
    if (notificationUnavailableRef.current) {
      return false;
    }

    try {
      const permission = await Notifications.getPermissionsAsync();
      if (!permission.granted) {
        await Notifications.requestPermissionsAsync();
      }

      return true;
    } catch {
      notificationUnavailableRef.current = true;
      return false;
    }
  }, [ensureNotificationHandler]);

  const scheduleHabitReminders = useCallback(async () => {
    if (notificationUnavailableRef.current) {
      return;
    }

    const Notifications = await getNotificationsModule();
    if (!hasNotificationApis(Notifications)) {
      notificationUnavailableRef.current = true;
      return;
    }

    const canNotify = await ensureNotifications();
    if (!canNotify) {
      return;
    }

    for (const habit of habits) {
      const time = getReminderHourMinute(habit.reminder_time);
      if (!time) continue;

      try {
        if (reminderIdsRef.current[habit.id]) {
          await Notifications.cancelScheduledNotificationAsync(reminderIdsRef.current[habit.id]);
        }

        const id = await Notifications.scheduleNotificationAsync({
          content: {
            title: habit.title,
            body: 'Time to complete your habit ✨',
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: time.hour,
            minute: time.minute,
          },
        });

        reminderIdsRef.current[habit.id] = id;
      } catch {
        notificationUnavailableRef.current = true;
        return;
      }
    }
  }, [ensureNotifications, habits]);

  const triggerMissedNudge = useCallback(async () => {
    if (notificationUnavailableRef.current) {
      return;
    }

    const Notifications = await getNotificationsModule();
    if (!hasNotificationApis(Notifications)) {
      notificationUnavailableRef.current = true;
      return;
    }

    const todayKey = toDateKey(new Date());
    if (lastNudgeDateRef.current === todayKey) return;

    for (const habit of habits) {
      const completed = (logsByHabit[habit.id] ?? []).map((item) => item.completed_date);
      const missed = getMissedLastTwoRequiredDays(
        {
          frequency_type: habit.frequency_type,
          frequency_data: habit.frequency_data,
        },
        completed,
        new Date()
      );

      if (missed) {
        try {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: habit.title,
              body: "You're 2 days away from consistency. Restart today 💪",
            },
            trigger: null,
          });
          lastNudgeDateRef.current = todayKey;
          break;
        } catch {
          notificationUnavailableRef.current = true;
          return;
        }
      }
    }
  }, [habits, logsByHabit]);

  useEffect(() => {
    void loadHabits({ reset: true });
  }, [loadHabits]);

  useEffect(() => {
    if (habits.length === 0) return;
    void scheduleHabitReminders();
    void triggerMissedNudge();
  }, [habits, logsByHabit, scheduleHabitReminders, triggerMissedNudge]);

  return {
    habits,
    logsByHabit,
    achievementsByHabit,
    metricsByHabit,
    isLoading,
    isLoadingMore,
    hasMore,
    motivationMessage,
    loadHabits,
    createHabit,
    completeHabit,
    undoHabitCompletion,
    addNoteToCompletion,
    weeklyCompletionPercent,
    monthlyCompletionPercent,
  };
}
