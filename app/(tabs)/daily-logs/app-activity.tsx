import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  NativeModules,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';

type NativeAppUsage = {
  packageName: string;
  appName: string;
  totalTimeMs: number;
};

type WeeklyUsage = {
  label: string;
  totalTimeMs: number;
};

type ScreenTimePayload = {
  totalTimeMs: number;
  generatedAt: number;
  apps: NativeAppUsage[];
  weekly: WeeklyUsage[];
};

type ScreenTimeNativeModule = {
  isUsageAccessGranted: () => Promise<boolean>;
  getDateUsage: (dateMs: number) => Promise<ScreenTimePayload>;
};

const CHART_COLORS = [
  '#4C8DFF',
  '#FF5252',
  '#FFCA2D',
  '#00C389',
  '#AF6CFF',
  '#FF7A2D',
  '#00B8D9',
  '#F43F8E',
];

const screenTimeModule = NativeModules.ScreenTimeModule as ScreenTimeNativeModule | undefined;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 10,
  },
  topTabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  topTab: {
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
  },
  topTabText: {
    fontSize: 13,
    fontWeight: '600',
  },
  dateNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  dateNavButton: {
    padding: 6,
  },
  dateNavText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  totalSection: {
    marginHorizontal: 16,
    marginBottom: 18,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  totalTime: {
    fontSize: 36,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  totalLabel: {
    fontSize: 12,
    opacity: 0.7,
    textAlign: 'center',
    marginTop: 6,
  },
  appList: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  appCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  appIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  appIconLetter: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  appInfo: {
    flex: 1,
  },
  appName: {
    fontSize: 15,
    fontWeight: '600',
  },
  appTimeRow: {
    flexDirection: 'row',
    marginTop: 4,
    gap: 8,
  },
  appTime: {
    fontSize: 12,
    opacity: 0.7,
  },
  appProgressBg: {
    marginTop: 8,
    height: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  appProgressFill: {
    height: '100%',
    borderRadius: 999,
  },
  emptyWrap: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
    marginHorizontal: 16,
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
    opacity: 0.7,
    lineHeight: 18,
  },
  loadingWrap: {
    marginHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
  },
});

function formatDuration(totalMs: number) {
  const totalMinutes = Math.max(0, Math.floor(totalMs / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${minutes}m`;
  }

  return `${hours}h ${minutes}m`;
}

function formatShort(totalMs: number) {
  const totalMinutes = Math.max(0, Math.floor(totalMs / 60000));
  if (totalMinutes < 60) {
    return `${totalMinutes}m`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (minutes === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${minutes}m`;
}

export default function AppActivityScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const textColor = isDark ? '#F5F7FB' : '#151820';
  const bgColor = isDark ? '#090B10' : '#F4F6FC';
  const cardColor = isDark ? '#121722' : '#FFFFFF';
  const borderColor = isDark ? '#222A39' : '#DEE4F1';
  const mutedColor = isDark ? '#9AA6BC' : '#667085';

  const [loading, setLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);
  const [payload, setPayload] = useState<ScreenTimePayload | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date());

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const loadUsageForDate = useCallback(async (date: Date) => {
    if (Platform.OS !== 'android' || !screenTimeModule) {
      setHasAccess(false);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const granted = await screenTimeModule.isUsageAccessGranted();
      setHasAccess(granted);

      if (!granted) {
        setPayload(null);
        setLoading(false);
        return;
      }

      const dateMs = date.getTime();
      const result = await screenTimeModule.getDateUsage(dateMs);
      setPayload(result);
      setLoading(false);

      fadeAnim.setValue(0);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    } catch {
      setLoading(false);
    }
  }, [fadeAnim]);

  useFocusEffect(
    useCallback(() => {
      loadUsageForDate(selectedDate);
    }, [selectedDate, loadUsageForDate])
  );

  const usageApps = useMemo(() => (payload?.apps ?? []), [payload?.apps]);
  const totalTimeMs = payload?.totalTimeMs ?? 0;

  const formatDateLabel = (date: Date) => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    }
    if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    }

    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const goToPreviousDay = () => {
    const prev = new Date(selectedDate);
    prev.setDate(prev.getDate() - 1);
    setSelectedDate(prev);
  };

  const goToNextDay = () => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + 1);
    const today = new Date();
    if (next <= today) {
      setSelectedDate(next);
    }
  };

  const canGoForward = selectedDate < new Date();

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: textColor }]}>App activity</Text>
          <View style={styles.topTabs}>
            <Pressable
              onPress={() => router.replace('/(tabs)/daily-logs/screen-time')}
              style={[styles.topTab, { backgroundColor: cardColor, borderColor }]}
            >
              <Text style={[styles.topTabText, { color: textColor }]}>Screen time</Text>
            </Pressable>
            <View style={[styles.topTab, { backgroundColor: '#4C8DFF', borderColor: '#4C8DFF' }]}>
              <Text style={[styles.topTabText, { color: '#FFFFFF' }]}>App activity</Text>
            </View>
          </View>
        </View>

        <View style={[styles.dateNav, { backgroundColor: cardColor, borderColor }]}>
          <Pressable style={styles.dateNavButton} onPress={goToPreviousDay}>
            <MaterialCommunityIcons name="chevron-left" size={24} color="#4C8DFF" />
          </Pressable>
          <Text style={[styles.dateNavText, { color: textColor }]}>{formatDateLabel(selectedDate)}</Text>
          <Pressable
            style={[styles.dateNavButton, { opacity: canGoForward ? 1 : 0.5 }]}
            onPress={goToNextDay}
            disabled={!canGoForward}>
            <MaterialCommunityIcons
              name="chevron-right"
              size={24}
              color={canGoForward ? '#4C8DFF' : mutedColor}
            />
          </Pressable>
        </View>

        {loading && (
          <View style={[styles.loadingWrap, { backgroundColor: cardColor, borderColor }]}>
            <ActivityIndicator size="large" color="#4C8DFF" />
            <Text style={[styles.totalLabel, { color: mutedColor, marginTop: 10 }]}>Loading...</Text>
          </View>
        )}

        {!loading && hasAccess && payload && (
          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [
                {
                  translateY: fadeAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [10, 0],
                  }),
                },
              ],
            }}>
            <View style={[styles.totalSection, { backgroundColor: cardColor, borderColor }]}>
              <Text style={[styles.totalTime, { color: textColor }]}>
                {formatDuration(totalTimeMs)}
              </Text>
              <Text style={[styles.totalLabel, { color: mutedColor }]}>Total usage today</Text>
            </View>

            {usageApps.length === 0 && (
              <View style={[styles.emptyWrap, { backgroundColor: cardColor, borderColor }]}>
                <Text style={[styles.emptyText, { color: mutedColor }]}>
                  No app usage recorded for this date.
                </Text>
              </View>
            )}

            {usageApps.length > 0 && (
              <View style={styles.appList}>
                {usageApps.map((app, index) => {
                  const color = CHART_COLORS[index % CHART_COLORS.length];
                  const percent = totalTimeMs > 0 ? (app.totalTimeMs / totalTimeMs) * 100 : 0;

                  return (
                    <View
                      key={`${app.packageName}-${index}`}
                      style={[styles.appCard, { backgroundColor: cardColor, borderColor }]}>
                      <View style={[styles.appIcon, { backgroundColor: color }]}>
                        <Text style={styles.appIconLetter}>
                          {app.appName.slice(0, 1).toUpperCase()}
                        </Text>
                      </View>
                      <View style={styles.appInfo}>
                        <Text style={[styles.appName, { color: textColor }]} numberOfLines={1}>
                          {app.appName}
                        </Text>
                        <View style={styles.appTimeRow}>
                          <Text style={[styles.appTime, { color: mutedColor }]}>
                            {formatShort(app.totalTimeMs)}
                          </Text>
                          <Text style={[styles.appTime, { color: mutedColor }]}>
                            {percent.toFixed(1)}%
                          </Text>
                        </View>
                        <View style={[styles.appProgressBg, { backgroundColor: borderColor }]}>
                          <View
                            style={[styles.appProgressFill, { width: `${percent}%`, backgroundColor: color }]}
                          />
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </Animated.View>
        )}

        {!loading && !hasAccess && (
          <View style={[styles.emptyWrap, { backgroundColor: cardColor, borderColor }]}>
            <Text style={[styles.emptyText, { color: mutedColor }]}>
              Usage access not granted. Enable in settings to see app activity.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
