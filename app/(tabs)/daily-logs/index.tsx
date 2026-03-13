import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import {
    Bell,
    BookText,
    Droplets,
    Footprints,
    LucideIcon,
    MoonStar,
    Smartphone,
    Smile,
    Wallet,
} from 'lucide-react-native';
import React, { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import {
    Animated,
    Easing,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { getApiBaseUrl } from '@/constants/api';
import { useAuthUser } from '@/hooks/use-auth-user';
import { getAuthorizationHeader } from '@/lib/backend-auth';
import { useOfflineSync } from '@/src/hooks/useOfflineSync';

type ModuleCardData = {
  title: string;
  route: string;
  metric: string;
  subMetric: string;
  progress: number;
  icon: LucideIcon;
};

type ModuleCardProps = {
  item: ModuleCardData;
  index: number;
};

type StepsTodayResponse = {
  data?: {
    total_steps?: number;
    goal_steps?: number;
  };
};

type WaterLogRecord = {
  amount: number;
};

type SleepLogRecord = {
  hours: number;
};

type MoodLogRecord = {
  mood: string;
  emoji: string;
};

type DailyNoteRecord = {
  id: string;
};

type FinancialRecord = {
  transaction_type: 'income' | 'expense';
  amount: number;
};

const API_BASE_URL = getApiBaseUrl();
const WATER_GOAL_LITERS = 2.5;
const WATER_GOAL_ML = WATER_GOAL_LITERS * 1000;
const SLEEP_GOAL_HOURS = 8;

const MODULES: ModuleCardData[] = [
  {
    title: 'Daily Logs',
    route: '/(tabs)/daily-logs/daily-notes',
    metric: '3',
    subMetric: 'Entries',
    progress: 64,
    icon: BookText,
  },
  {
    title: 'Reminders',
    route: '/(tabs)/daily-logs/reminders',
    metric: '2',
    subMetric: 'Pending',
    progress: 34,
    icon: Bell,
  },
  {
    title: 'Finance',
    route: '/(tabs)/daily-logs/financial-logs',
    metric: '₹1,850',
    subMetric: 'Spent',
    progress: 72,
    icon: Wallet,
  },
  {
    title: 'Screen Time',
    route: '/(tabs)/daily-logs/screen-time',
    metric: '3h 12m',
    subMetric: 'Today',
    progress: 52,
    icon: Smartphone,
  },
  {
    title: 'Sleep',
    route: '/(tabs)/daily-logs/sleep-tracker',
    metric: '6h 45m',
    subMetric: 'Last night',
    progress: 78,
    icon: MoonStar,
  },
  {
    title: 'Water',
    route: '/(tabs)/daily-logs/water-intake',
    metric: '1.2L',
    subMetric: 'of 2.5L',
    progress: 48,
    icon: Droplets,
  },
  {
    title: 'Steps',
    route: '/(tabs)/daily-logs/steps-count',
    metric: '4,500',
    subMetric: 'of 10,000',
    progress: 45,
    icon: Footprints,
  },
  {
    title: 'Mood',
    route: '/(tabs)/daily-logs/mood-tracker',
    metric: '😌',
    subMetric: 'Calm',
    progress: 86,
    icon: Smile,
  },
];

function createDefaultModules(): ModuleCardData[] {
  return MODULES.map((item) => ({ ...item }));
}

function createEmptyModules(): ModuleCardData[] {
  return MODULES.map((item) => {
    if (item.title === 'Daily Logs') {
      return { ...item, metric: '0', subMetric: 'Start your first log today!', progress: 0 };
    }

    if (item.title === 'Finance') {
      return { ...item, metric: '₹0', subMetric: 'Spent', progress: 0 };
    }

    if (item.title === 'Sleep') {
      return { ...item, metric: '0h 0m', subMetric: 'No logs', progress: 0 };
    }

    if (item.title === 'Water') {
      return { ...item, metric: '0.0L', subMetric: `of ${WATER_GOAL_LITERS}L`, progress: 0 };
    }

    if (item.title === 'Steps') {
      return { ...item, metric: '0', subMetric: 'of 10,000', progress: 0 };
    }

    if (item.title === 'Mood') {
      return { ...item, metric: '🙂', subMetric: 'No logs', progress: 0 };
    }

    return { ...item };
  });
}

const EMPTY_MODULES = createEmptyModules();
const EMPTY_STATS = {
  steps: '0',
  water: '0.0L',
  sleep: '0h 0m',
};

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function getTodayKey(dateInput: Date = new Date()): string {
  return dateInput.toISOString().slice(0, 10);
}

function formatHoursLabel(hoursValue: number): string {
  const safeHours = Number.isFinite(hoursValue) ? Math.max(0, hoursValue) : 0;
  const fullHours = Math.floor(safeHours);
  const minutes = Math.round((safeHours - fullHours) * 60);
  return `${fullHours}h ${minutes}m`;
}

async function fetchJson<T>(url: string): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const authHeader = await getAuthorizationHeader();
    if (!authHeader) {
      return null;
    }

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Authorization: authHeader,
      },
    });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const ModuleCard = memo(function ModuleCard({ item, index }: ModuleCardProps) {
  const router = useRouter();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const Icon = item.icon;
  const progressPercent = Math.max(0, Math.min(100, item.progress));

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      delay: index * 50,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [fadeAnim, index]);

  const onPressIn = useCallback(() => {
    Animated.spring(scaleAnim, {
      toValue: 0.96,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  const onPressOut = useCallback(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  const onPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(item.route as never);
  }, [router, item.route]);

  return (
    <Animated.View style={[styles.cardContainer, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
      <Pressable onPressIn={onPressIn} onPressOut={onPressOut} onPress={onPress} style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.iconContainer}>
            <Icon size={20} color="#6B9FFF" strokeWidth={2.5} />
          </View>
          <Text style={styles.cardTitle}>{item.title}</Text>
        </View>
        
        <View style={styles.cardBody}>
          <Text style={styles.cardMetric}>{item.metric}</Text>
          <Text style={styles.cardSubMetric}>{item.subMetric}</Text>
        </View>

        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
});

export default function DailyLogsHubScreen() {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const { displayName, userId } = useAuthUser();
  const { triggerSync, pullFromCloud } = useOfflineSync();
  const [modules, setModules] = React.useState<ModuleCardData[]>(EMPTY_MODULES);
  const [quickStats, setQuickStats] = React.useState(EMPTY_STATS);
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  // Calculate average progress
  const averageProgress = useMemo(() => {
    const total = modules.reduce((sum, module) => sum + module.progress, 0);
    return modules.length > 0 ? Math.round(total / modules.length) : 0;
  }, [modules]);

  const loadDashboardData = useCallback(async () => {
    if (!userId) {
      setModules(createEmptyModules());
      setQuickStats(EMPTY_STATS);
      return;
    }

    const dateKey = getTodayKey();

    const [stepsPayload, waterPayload, sleepPayload, moodPayload, notesPayload, financePayload] =
      await Promise.all([
        fetchJson<StepsTodayResponse>(
          `${API_BASE_URL}/steps-logs/today?log_date=${encodeURIComponent(dateKey)}`
        ),
        fetchJson<{ data: WaterLogRecord[] }>(`${API_BASE_URL}/water-logs`),
        fetchJson<{ data: SleepLogRecord[] }>(`${API_BASE_URL}/sleep-logs`),
        fetchJson<{ data: MoodLogRecord[] }>(`${API_BASE_URL}/mood-logs`),
        fetchJson<{ data: DailyNoteRecord[] }>(`${API_BASE_URL}/daily-notes`),
        fetchJson<{ data: FinancialRecord[] }>(`${API_BASE_URL}/financial-logs`),
      ]);

    const nextModules = createDefaultModules();

    const updateModule = (title: string, patch: Partial<ModuleCardData>) => {
      const index = nextModules.findIndex((module) => module.title === title);
      if (index >= 0) {
        nextModules[index] = {
          ...nextModules[index],
          ...patch,
        };
      }
    };

    const totalSteps = Number(stepsPayload?.data?.total_steps ?? 0);
    const goalSteps = Math.max(1000, Number(stepsPayload?.data?.goal_steps ?? 10000));
    const stepsProgress = clampPercent((totalSteps / goalSteps) * 100);
    const stepsMetric = Math.max(0, Math.floor(totalSteps)).toLocaleString('en-IN');

    updateModule('Steps', {
      metric: stepsMetric,
      subMetric: `of ${goalSteps.toLocaleString('en-IN')}`,
      progress: stepsProgress,
    });

    const waterRecords = waterPayload?.data ?? [];
    const totalWaterMl = waterRecords.reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
    const waterLiters = totalWaterMl / 1000;
    const waterMetric = `${waterLiters.toFixed(1)}L`;

    updateModule('Water', {
      metric: waterMetric,
      subMetric: `of ${WATER_GOAL_LITERS}L`,
      progress: clampPercent((totalWaterMl / WATER_GOAL_ML) * 100),
    });

    const sleepRecords = sleepPayload?.data ?? [];
    const latestSleepHours = Number(sleepRecords[0]?.hours ?? 0);
    const sleepMetric = formatHoursLabel(latestSleepHours);

    updateModule('Sleep', {
      metric: sleepMetric,
      subMetric: sleepRecords.length > 0 ? 'Last night' : 'No logs',
      progress: clampPercent((latestSleepHours / SLEEP_GOAL_HOURS) * 100),
    });

    const moodRecords = moodPayload?.data ?? [];
    const latestMood = moodRecords[0];
    updateModule('Mood', {
      metric: latestMood?.emoji || '🙂',
      subMetric: latestMood?.mood || 'No logs',
      progress: latestMood ? 100 : 0,
    });

    const notesCount = notesPayload?.data?.length ?? 0;
    updateModule('Daily Logs', {
      metric: `${notesCount}`,
      subMetric: notesCount > 0 ? 'Keep logging, you are building your story!' : 'Start your first log today!',
      progress: clampPercent(notesCount * 20),
    });

    const financeRecords = financePayload?.data ?? [];
    const totalSpent = financeRecords
      .filter((record) => record.transaction_type === 'expense')
      .reduce((sum, record) => sum + Number(record.amount || 0), 0);
    updateModule('Finance', {
      metric: `₹${Math.round(totalSpent).toLocaleString('en-IN')}`,
      subMetric: 'Spent',
      progress: clampPercent((totalSpent / 5000) * 100),
    });

    setQuickStats({
      steps: stepsMetric,
      water: waterMetric,
      sleep: sleepMetric,
    });
    setModules(nextModules);
  }, [userId]);

  useEffect(() => {
    setModules(createEmptyModules());
    setQuickStats(EMPTY_STATS);
  }, [userId]);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();

    void loadDashboardData();
  }, [fadeAnim, loadDashboardData]);

  useFocusEffect(
    useCallback(() => {
      void loadDashboardData();
    }, [loadDashboardData])
  );

  // Circle progress values
  const circleSize = 180;
  const strokeWidth = 12;
  const radius = (circleSize - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const progressOffset = circumference - (averageProgress / 100) * circumference;

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await triggerSync();
      await pullFromCloud();
      await loadDashboardData();
    } finally {
      setIsRefreshing(false);
    }
  }, [loadDashboardData, pullFromCloud, triggerSync]);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              void handleRefresh();
            }}
            tintColor="#4A90FF"
          />
        }
      >
        <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.greeting}>Good Evening, {displayName} 👋</Text>
          </View>

          {/* Circular Progress */}
          <View style={styles.circleContainer}>
            <Svg width={circleSize} height={circleSize}>
              {/* Background Circle */}
              <Circle
                cx={circleSize / 2}
                cy={circleSize / 2}
                r={radius}
                stroke="#1E2B3F"
                strokeWidth={strokeWidth}
                fill="none"
              />
              {/* Progress Circle */}
              <Circle
                cx={circleSize / 2}
                cy={circleSize / 2}
                r={radius}
                stroke="#4A90FF"
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={progressOffset}
                strokeLinecap="round"
                rotation="-90"
                origin={`${circleSize / 2}, ${circleSize / 2}`}
              />
            </Svg>
            <View style={styles.circleCenter}>
              <Text style={styles.circleNumber}>{averageProgress}</Text>
              <Text style={styles.circleLabel}>%</Text>
            </View>
          </View>

          {/* Quick Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{quickStats.steps}</Text>
              <Text style={styles.statLabel}>Steps</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{quickStats.water}</Text>
              <Text style={styles.statLabel}>Water</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{quickStats.sleep}</Text>
              <Text style={styles.statLabel}>Sleep</Text>
            </View>
          </View>

          {/* Modules Grid */}
          <View style={styles.modulesSection}>
            <Text style={styles.sectionTitle}>Your Logs</Text>
            <View style={styles.grid}>
              {modules.map((item, index) => (
                <View key={item.title} style={styles.gridItem}>
                  <ModuleCard item={item} index={index} />
                </View>
              ))}
            </View>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0A0F1C',
  },
  scrollContent: {
    paddingBottom: 100,
  },
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  greeting: {
    fontSize: 18,
    fontWeight: '700',
    color: '#E8EDF5',
  },
  // Circular Progress
  circleContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 24,
    position: 'relative',
  },
  circleCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleNumber: {
    fontSize: 64,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  circleLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#7B8BA0',
    marginTop: -8,
  },
  // Quick Stats
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 20,
    marginHorizontal: 20,
    backgroundColor: '#141B2A',
    borderRadius: 16,
    marginBottom: 24,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#7B8BA0',
  },
  statDivider: {
    width: 1,
    height: 36,
    backgroundColor: '#232D40',
  },
  // Modules Section
  modulesSection: {
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#8A9BB5',
    marginBottom: 14,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  gridItem: {
    width: '50%',
    paddingHorizontal: 6,
    marginBottom: 12,
  },
  // Card Styles
  cardContainer: {
    flex: 1,
  },
  card: {
    backgroundColor: '#141B2A',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E2838',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#1A2436',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#C5D1E5',
  },
  cardBody: {
    marginBottom: 12,
  },
  cardMetric: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  cardSubMetric: {
    fontSize: 12,
    fontWeight: '500',
    color: '#7B8BA0',
  },
  progressContainer: {
    marginTop: 4,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#1A2436',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4A90FF',
    borderRadius: 3,
  },
});
