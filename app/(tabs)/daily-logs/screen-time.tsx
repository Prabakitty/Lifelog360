import { Ionicons } from '@expo/vector-icons';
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
import Svg, { Circle } from 'react-native-svg';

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
  openUsageAccessSettings: () => Promise<boolean>;
  getTodayUsage: (limit: number) => Promise<ScreenTimePayload>;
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
    paddingTop: 16,
    paddingBottom: 10,
  },
  title: {
    fontSize: 35,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  sectionWrapper: {
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topTabs: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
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
  chip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 12,
  },
  totalTime: {
    fontSize: 46,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 8,
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 13,
    opacity: 0.7,
    textAlign: 'center',
    marginTop: 5,
  },
  donutWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    marginBottom: 10,
  },
  donutCenter: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: 'center',
    alignItems: 'center',
  },
  donutCenterTop: {
    fontSize: 11,
    letterSpacing: 0.7,
    opacity: 0.65,
  },
  donutCenterTime: {
    marginTop: 4,
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  smallStatRow: {
    flexDirection: 'row',
    marginTop: 14,
    gap: 12,
  },
  smallStat: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  smallStatLabel: {
    fontSize: 12,
    opacity: 0.7,
  },
  smallStatValue: {
    marginTop: 4,
    fontSize: 18,
    fontWeight: '700',
  },
  button: {
    marginTop: 12,
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 140,
    paddingHorizontal: 4,
    marginTop: 6,
  },
  weekItem: {
    alignItems: 'center',
    gap: 6,
    width: 34,
  },
  weekBarBg: {
    width: 20,
    height: 96,
    borderRadius: 99,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  weekBarFill: {
    width: '100%',
    borderRadius: 99,
    minHeight: 3,
  },
  weekLabel: {
    fontSize: 12,
    opacity: 0.75,
  },
  appCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  appIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 11,
  },
  appIconLetter: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 18,
  },
  appInfo: {
    flex: 1,
  },
  appName: {
    fontSize: 17,
    fontWeight: '600',
  },
  appTime: {
    marginTop: 2,
    fontSize: 13,
    opacity: 0.75,
  },
  appProgressBg: {
    marginTop: 8,
    height: 5,
    borderRadius: 99,
    overflow: 'hidden',
  },
  appProgressFill: {
    height: '100%',
    borderRadius: 99,
  },
  emptyWrap: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
    opacity: 0.75,
    lineHeight: 19,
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
    return `${totalMinutes} min`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (minutes === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${minutes}m`;
}

export default function ScreenTimeScreen() {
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
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [payload, setPayload] = useState<ScreenTimePayload | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const loadScreenTime = useCallback(async () => {
    if (Platform.OS !== 'android' || !screenTimeModule) {
      setHasAccess(false);
      setLoading(false);
      setErrorMessage('This feature is currently supported only on Android devices.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const granted = await screenTimeModule.isUsageAccessGranted();
      setHasAccess(granted);

      if (!granted) {
        setPayload(null);
        setLoading(false);
        return;
      }

      const result = await screenTimeModule.getTodayUsage(12);
      setPayload(result);
      setLoading(false);

      fadeAnim.setValue(0);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }).start();
    } catch {
      setLoading(false);
      setErrorMessage('Unable to load screen time usage right now.');
    }
  }, [fadeAnim]);

  useFocusEffect(
    useCallback(() => {
      loadScreenTime();
    }, [loadScreenTime])
  );

  const usageApps = useMemo(() => (payload?.apps ?? []), [payload?.apps]);
  const totalTimeMs = payload?.totalTimeMs ?? 0;
  const topApp = usageApps[0];

  // Group into top 4 + "Other"
  const top4Apps = useMemo(() => usageApps.slice(0, 4), [usageApps]);
  const otherTimeMs = useMemo(
    () => usageApps.slice(4).reduce((sum, app) => sum + app.totalTimeMs, 0),
    [usageApps]
  );

  const donutApps = useMemo(() => {
    const apps = [...top4Apps];
    if (otherTimeMs > 0) {
      apps.push({
        packageName: 'other',
        appName: 'Other',
        totalTimeMs: otherTimeMs,
      });
    }
    return apps;
  }, [top4Apps, otherTimeMs]);
  const weekly = payload?.weekly ?? [];
  const maxWeekly = Math.max(...weekly.map((item) => item.totalTimeMs), 1);

  const ringSize = 210;
  const strokeWidth = 20;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const openAccessSettings = async () => {
    if (!screenTimeModule) {
      return;
    }

    try {
      await screenTimeModule.openUsageAccessSettings();
      setTimeout(() => {
        loadScreenTime();
      }, 1000);
    } catch {
      setErrorMessage('Unable to open Android usage access settings.');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: textColor }]}>App activity details</Text>
          <View style={styles.topTabs}>
            <View style={[styles.topTab, { backgroundColor: '#4C8DFF', borderColor: '#4C8DFF' }]}>
              <Text style={[styles.topTabText, { color: '#FFFFFF' }]}>Screen time</Text>
            </View>
            <Pressable
              onPress={() => router.push('/(tabs)/daily-logs/app-activity')}
              style={[styles.topTab, { backgroundColor: cardColor, borderColor }]}
            >
              <Text style={[styles.topTabText, { color: textColor }]}>App activity</Text>
            </Pressable>
          </View>
        </View>

        {loading && (
          <View style={[styles.sectionWrapper, { backgroundColor: cardColor, borderColor }]}> 
            <ActivityIndicator size="large" color="#4C8DFF" />
            <Text style={[styles.subtitle, { color: mutedColor, marginTop: 10 }]}>Loading live usage data...</Text>
          </View>
        )}

        {!loading && !hasAccess && (
          <View style={[styles.sectionWrapper, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionTitle, { color: textColor, marginBottom: 0 }]}>Usage Access Needed</Text>
              <Ionicons name="shield-checkmark-outline" size={20} color="#4C8DFF" />
            </View>
            <Text style={[styles.subtitle, { color: mutedColor, textAlign: 'left' }]}> 
              To show real screen time like Digital Wellbeing, allow Usage Access for this app in Android settings.
            </Text>
            <Pressable style={[styles.button, { backgroundColor: '#4C8DFF' }]} onPress={openAccessSettings}>
              <Text style={styles.buttonText}>Open Usage Access Settings</Text>
            </Pressable>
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
                    outputRange: [14, 0],
                  }),
                },
              ],
            }}>
            <View style={[styles.sectionWrapper, { backgroundColor: cardColor, borderColor }]}>
              <View style={styles.rowBetween}>
                <View style={[styles.chip, { backgroundColor: '#4C8DFF' }]}>
                  <Text style={styles.chipText}>TODAY</Text>
                </View>
                <Text style={{ color: mutedColor, fontSize: 12 }}>
                  Updated {new Date(payload.generatedAt).toLocaleTimeString()}
                </Text>
              </View>

              <Text style={[styles.totalTime, { color: textColor }]}>{formatDuration(totalTimeMs)}</Text>
              <Text style={[styles.subtitle, { color: mutedColor }]}>Total foreground usage time</Text>

              <View style={styles.donutWrap}>
                <Svg width={ringSize} height={ringSize}>
                  <Circle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={radius}
                    stroke={isDark ? '#20293A' : '#E8EDF7'}
                    strokeWidth={strokeWidth}
                    fill="none"
                  />

                  {donutApps.map((app, index) => {
                    const fraction = totalTimeMs > 0 ? app.totalTimeMs / totalTimeMs : 0;
                    const dashLength = circumference * fraction;
                    const previous = donutApps
                      .slice(0, index)
                      .reduce((sum, item) => sum + (totalTimeMs > 0 ? item.totalTimeMs / totalTimeMs : 0), 0);

                    return (
                      <Circle
                        key={`${app.packageName}-${index}`}
                        cx={ringSize / 2}
                        cy={ringSize / 2}
                        r={radius}
                        stroke={CHART_COLORS[index % CHART_COLORS.length]}
                        strokeWidth={strokeWidth}
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={`${dashLength} ${circumference}`}
                        strokeDashoffset={-previous * circumference}
                        transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
                      />
                    );
                  })}
                </Svg>

                <View style={[styles.donutCenter, { backgroundColor: cardColor, borderColor, borderWidth: 1 }]}> 
                  <Text style={[styles.donutCenterTop, { color: mutedColor }]}>MOST USED</Text>
                  <Text style={[styles.donutCenterTime, { color: textColor }]}> 
                    {topApp ? topApp.appName : 'No data'}
                  </Text>
                </View>
              </View>

              <View style={styles.smallStatRow}>
                <View style={[styles.smallStat, { backgroundColor: isDark ? '#111C2E' : '#F2F7FF', borderColor }]}> 
                  <Text style={[styles.smallStatLabel, { color: mutedColor }]}>Top App Time</Text>
                  <Text style={[styles.smallStatValue, { color: textColor }]}> 
                    {topApp ? formatShort(topApp.totalTimeMs) : '0 min'}
                  </Text>
                </View>
                <View style={[styles.smallStat, { backgroundColor: isDark ? '#1A1725' : '#F8F3FF', borderColor }]}> 
                  <Text style={[styles.smallStatLabel, { color: mutedColor }]}>Apps Active</Text>
                  <Text style={[styles.smallStatValue, { color: textColor }]}>{usageApps.length}</Text>
                </View>
              </View>
            </View>

            <View style={[styles.sectionWrapper, { backgroundColor: cardColor, borderColor }]}>
              <Text style={[styles.sectionTitle, { color: textColor }]}>This Week</Text>
              <View style={styles.weekRow}>
                {weekly.map((item, index) => {
                  const ratio = item.totalTimeMs / maxWeekly;

                  return (
                    <View key={`${item.label}-${index}`} style={styles.weekItem}>
                      <View style={[styles.weekBarBg, { backgroundColor: isDark ? '#1A2232' : '#E6ECF8' }]}>
                        <View
                          style={[
                            styles.weekBarFill,
                            {
                              height: `${Math.max(6, ratio * 100)}%`,
                              backgroundColor: '#4C8DFF',
                            },
                          ]}
                        />
                      </View>
                      <Text style={[styles.weekLabel, { color: mutedColor }]}>{item.label}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </Animated.View>
        )}

        {errorMessage && (
          <View style={[styles.sectionWrapper, { backgroundColor: cardColor, borderColor }]}>
            <Text style={[styles.emptyText, { color: mutedColor }]}>{errorMessage}</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
