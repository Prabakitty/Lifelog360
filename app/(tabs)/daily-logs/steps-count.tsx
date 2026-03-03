import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { getApiBaseUrl } from '@/constants/api';
import { useAuthUser } from '@/hooks/use-auth-user';
import { useColorScheme } from '@/hooks/use-color-scheme';

const API_BASE_URL = getApiBaseUrl();
const DEFAULT_GOAL = 10000;

type StepsTodayResponse = {
  data: {
    total_steps: number;
    session_steps: number;
    goal_steps: number;
    distance_km: number;
    calories_kcal: number;
    updated_at: string;
  };
};

function getTodayKey(dateInput: Date = new Date()): string {
  return dateInput.toISOString().slice(0, 10);
}

function toFixed(value: number, digits: number): string {
  return Number.isFinite(value) ? value.toFixed(digits) : '0';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  headerCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    marginTop: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 20,
    textAlign: 'center',
  },
  stepsValue: {
    fontSize: 48,
    fontWeight: '700',
    marginTop: 12,
  },
  stepsLabel: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: 4,
  },
  infoCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginTop: 16,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    opacity: 0.8,
    lineHeight: 18,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  metricCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  metricLabel: {
    fontSize: 12,
    opacity: 0.72,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 6,
  },
  statusRow: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statusText: {
    fontSize: 12,
    opacity: 0.72,
  },
});

export default function StepsCountScreen() {
  const colorScheme = useColorScheme();
  const { userId } = useAuthUser();
  const isDark = colorScheme === 'dark';
  const textColor = isDark ? '#F5F5F5' : '#1A1A1A';
  const bgColor = isDark ? '#0E0F12' : '#F6F7FB';
  const cardColor = isDark ? '#16181E' : '#FFFFFF';
  const borderColor = isDark ? '#262A33' : '#E3E6EF';
  const accentColor = '#3B82F6';

  const [todaySteps, setTodaySteps] = useState(0);
  const [sessionSteps, setSessionSteps] = useState(0);
  const [goalSteps, setGoalSteps] = useState(DEFAULT_GOAL);
  const [distanceKm, setDistanceKm] = useState(0);
  const [calories, setCalories] = useState(0);
  const [statusText, setStatusText] = useState('Connecting to sensor and cloud...');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [todayKey, setTodayKey] = useState(getTodayKey());

  const previousSensorReadingRef = useRef(0);
  const todayStepsRef = useRef(0);
  const sessionStepsRef = useRef(0);
  const goalStepsRef = useRef(DEFAULT_GOAL);
  const isSyncingRef = useRef(false);
  const lastSyncedStepsRef = useRef(-1);
  const lastSyncedSessionRef = useRef(-1);

  const updateDerivedStats = (steps: number) => {
    setDistanceKm(steps * 0.00078);
    setCalories(steps * 0.04);
  };

  const applyTotals = (total: number, session: number, goal: number) => {
    const safeTotal = Math.max(0, Math.floor(total));
    const safeSession = Math.max(0, Math.floor(session));
    const safeGoal = Math.max(1000, Math.floor(goal || DEFAULT_GOAL));

    todayStepsRef.current = safeTotal;
    sessionStepsRef.current = safeSession;
    goalStepsRef.current = safeGoal;

    setTodaySteps(safeTotal);
    setSessionSteps(safeSession);
    setGoalSteps(safeGoal);
    updateDerivedStats(safeTotal);
  };

  const fetchTodayFromBackend = async (dateKey: string) => {
    if (!userId) return;
    try {
      const response = await fetch(
        `${API_BASE_URL}/steps-logs/today?user_id=${encodeURIComponent(userId)}&log_date=${encodeURIComponent(dateKey)}`
      );
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const json = (await response.json()) as StepsTodayResponse;
      const backendTotal = Number(json?.data?.total_steps ?? 0);
      const backendSession = Number(json?.data?.session_steps ?? 0);
      const backendGoal = Number(json?.data?.goal_steps ?? DEFAULT_GOAL);

      applyTotals(backendTotal, backendSession, backendGoal);
      lastSyncedStepsRef.current = backendTotal;
      lastSyncedSessionRef.current = backendSession;
      setLastSyncedAt(json?.data?.updated_at ?? new Date().toISOString());
      setStatusText('Live steps with cloud sync enabled');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setStatusText(`Sensor live. Cloud read failed: ${message}`);
    }
  };

  const syncToBackend = async (dateKey: string, total: number, session: number) => {
    if (!userId) return;
    if (isSyncingRef.current) {
      return;
    }

    if (total === lastSyncedStepsRef.current && session === lastSyncedSessionRef.current) {
      return;
    }

    isSyncingRef.current = true;
    try {
      const response = await fetch(`${API_BASE_URL}/steps-logs/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: userId,
          log_date: dateKey,
          total_steps: total,
          session_steps: session,
          goal_steps: goalStepsRef.current,
          source: 'mobile_sensor',
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const json = (await response.json()) as StepsTodayResponse;
      const syncedTotal = Number(json?.data?.total_steps ?? total);
      const syncedSession = Number(json?.data?.session_steps ?? session);
      const syncedGoal = Number(json?.data?.goal_steps ?? goalStepsRef.current);

      applyTotals(syncedTotal, syncedSession, syncedGoal);
      lastSyncedStepsRef.current = syncedTotal;
      lastSyncedSessionRef.current = syncedSession;
      setLastSyncedAt(json?.data?.updated_at ?? new Date().toISOString());
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setStatusText(`Sensor live. Cloud sync failed: ${message}`);
    } finally {
      isSyncingRef.current = false;
    }
  };

  useEffect(() => {
    let mounted = true;
    let subscription: { remove: () => void } | null = null;

    const initPedometer = async () => {
      try {
        const sensorsModule = await import('expo-sensors');
        const pedometer = sensorsModule.Pedometer;

        if (!pedometer) {
          if (mounted) {
            setStatusText('Pedometer API not found. Rebuild with expo-sensors.');
          }
          return;
        }

        console.log('Requesting pedometer permissions...');
        const permission = await pedometer.requestPermissionsAsync();
        console.log('Permission result:', permission);
        
        if (!permission.granted) {
          if (mounted) {
            setStatusText('Motion permission denied. Please enable in app settings.');
          }
          return;
        }

        const available = await pedometer.isAvailableAsync();
        console.log('Pedometer available:', available);
        if (!available) {
          if (mounted) {
            setStatusText('Step sensor is not available on this device.');
          }
          return;
        }

        console.log('Starting live step counter...');
        previousSensorReadingRef.current = 0;

        await fetchTodayFromBackend(todayKey);

        subscription = pedometer.watchStepCount((result) => {
          if (!mounted) {
            return;
          }

          const currentReading = Math.max(0, result.steps || 0);
          const delta = currentReading - previousSensorReadingRef.current;
          previousSensorReadingRef.current = currentReading;

          if (delta <= 0) {
            return;
          }

          const nextTotal = todayStepsRef.current + delta;
          const nextSession = sessionStepsRef.current + delta;
          applyTotals(nextTotal, nextSession, goalStepsRef.current);
          setStatusText('Live steps from your mobile sensor (auto-synced)');
        });

        if (mounted) {
          setStatusText('Live steps from your mobile sensor');
        }
      } catch (error) {
        if (mounted) {
          const msg = error instanceof Error ? error.message : String(error);
          console.error('Pedometer error:', msg, error);
          setStatusText(`Error: ${msg.substring(0, 50)}`);
        }
      }
    };

    void initPedometer();

    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, [todayKey, userId]);

  useEffect(() => {
    const syncTimer = setTimeout(() => {
      void syncToBackend(todayKey, todayStepsRef.current, sessionStepsRef.current);
    }, 1200);

    return () => clearTimeout(syncTimer);
  }, [todaySteps, sessionSteps, todayKey]);

  useEffect(() => {
    const pollTimer = setInterval(() => {
      void fetchTodayFromBackend(todayKey);
    }, 15000);

    return () => clearInterval(pollTimer);
  }, [todayKey]);

  useEffect(() => {
    const dayChangeTimer = setInterval(() => {
      const current = getTodayKey();
      if (current !== todayKey) {
        previousSensorReadingRef.current = 0;
        lastSyncedStepsRef.current = -1;
        lastSyncedSessionRef.current = -1;
        applyTotals(0, 0, goalStepsRef.current);
        setTodayKey(current);
      }
    }, 60000);

    return () => clearInterval(dayChangeTimer);
  }, [todayKey]);

  const progressPct = Math.min(100, Math.round((todaySteps / goalSteps) * 100));

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      <View style={[styles.headerCard, { backgroundColor: cardColor, borderColor }]}>
        <Text style={[styles.title, { color: textColor }]}>Steps Count</Text>
        <Text style={[styles.subtitle, { color: textColor }]}>{statusText}</Text>
        <Ionicons name="walk-outline" size={42} color={accentColor} />
        <Text style={[styles.stepsValue, { color: textColor }]}>{todaySteps}</Text>
        <Text style={[styles.stepsLabel, { color: textColor }]}>Steps today</Text>

        <View style={styles.statusRow}>
          <Text style={[styles.statusText, { color: textColor }]}>Goal: {goalSteps.toLocaleString()}</Text>
          <Text style={[styles.statusText, { color: textColor }]}>{progressPct}% achieved</Text>
        </View>
      </View>

      <View style={styles.metricsRow}>
        <View style={[styles.metricCard, { backgroundColor: cardColor, borderColor }]}>
          <Text style={[styles.metricLabel, { color: textColor }]}>Session</Text>
          <Text style={[styles.metricValue, { color: textColor }]}>{sessionSteps}</Text>
        </View>
        <View style={[styles.metricCard, { backgroundColor: cardColor, borderColor }]}>
          <Text style={[styles.metricLabel, { color: textColor }]}>Distance</Text>
          <Text style={[styles.metricValue, { color: textColor }]}>{toFixed(distanceKm, 2)} km</Text>
        </View>
      </View>

      <View style={styles.metricsRow}>
        <View style={[styles.metricCard, { backgroundColor: cardColor, borderColor }]}>
          <Text style={[styles.metricLabel, { color: textColor }]}>Calories</Text>
          <Text style={[styles.metricValue, { color: textColor }]}>{toFixed(calories, 0)} kcal</Text>
        </View>
        <View style={[styles.metricCard, { backgroundColor: cardColor, borderColor }]}>
          <Text style={[styles.metricLabel, { color: textColor }]}>Last Sync</Text>
          <Text style={[styles.metricValue, { color: textColor }]}>
            {lastSyncedAt ? new Date(lastSyncedAt).toLocaleTimeString() : '--:--'}
          </Text>
        </View>
      </View>

      <View style={[styles.infoCard, { backgroundColor: cardColor, borderColor }]}>
        <Text style={[styles.infoTitle, { color: textColor }]}>Steps Sensor</Text>
        <Text style={[styles.infoText, { color: textColor }]}>
          Live sensor needs a native/dev build. Steps are auto-synced to backend for daily persistence and cross-device restore.
        </Text>
      </View>
    </View>
  );
}
