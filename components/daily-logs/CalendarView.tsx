import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { DailyLog } from '@/store/daily-logs-slice';

import { DailyLogsTheme, getMoodColor } from './types';

type CalendarViewProps = {
  logs: DailyLog[];
  theme: DailyLogsTheme;
};

const DAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function monthStart(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function CalendarView({ logs, theme }: CalendarViewProps) {
  const [cursor, setCursor] = useState(new Date());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [showHeatIntensity, setShowHeatIntensity] = useState(false);

  const byDate = useMemo(() => {
    return logs.reduce<Record<string, DailyLog[]>>((acc, log) => {
      const key = new Date(log.timestamp).toISOString().slice(0, 10);
      if (!acc[key]) {
        acc[key] = [];
      }
      acc[key].push(log);
      return acc;
    }, {});
  }, [logs]);

  const selectedDayLogs = selectedDateKey ? byDate[selectedDateKey] ?? [] : [];

  const cells = useMemo(() => {
    const first = monthStart(cursor);
    const firstWeekday = first.getDay();
    const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const result: Array<Date | null> = [];

    for (let i = 0; i < firstWeekday; i += 1) {
      result.push(null);
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      result.push(new Date(cursor.getFullYear(), cursor.getMonth(), day));
    }

    while (result.length % 7 !== 0) {
      result.push(null);
    }

    return result;
  }, [cursor]);

  return (
    <View style={styles.wrap}>
      <View style={styles.headerRow}>
        <Pressable onPress={() => setCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))}>
          <Ionicons name="chevron-back" size={18} color={theme.textPrimary} />
        </Pressable>

        <Text style={[styles.monthLabel, { color: theme.textPrimary }]}>
          {cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
        </Text>

        <Pressable onPress={() => setCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))}>
          <Ionicons name="chevron-forward" size={18} color={theme.textPrimary} />
        </Pressable>
      </View>

      <Pressable
        style={[styles.heatToggle, { borderColor: theme.border, backgroundColor: theme.cardBg }]}
        onPress={() => setShowHeatIntensity((prev) => !prev)}
      >
        <Text style={[styles.heatText, { color: theme.textSecondary }]}>GitHub-style mood heat intensity</Text>
        <Ionicons
          name={showHeatIntensity ? 'checkbox' : 'square-outline'}
          size={18}
          color={theme.accent}
        />
      </Pressable>

      <View style={styles.grid}>
        {DAY_HEADERS.map((day) => (
          <Text key={day} style={[styles.dayHeader, { color: theme.textSecondary }]}>
            {day}
          </Text>
        ))}

        {cells.map((date, idx) => {
          if (!date) {
            return <View key={`blank-${idx}`} style={styles.cell} />;
          }

          const key = date.toISOString().slice(0, 10);
          const logsForDay = byDate[key] ?? [];
          const intensity = Math.min(1, logsForDay.length / 4);

          return (
            <Pressable
              key={key}
              style={[
                styles.cell,
                styles.dateCell,
                {
                  borderColor: theme.border,
                  backgroundColor: showHeatIntensity
                    ? `rgba(59,130,246,${0.1 + intensity * 0.35})`
                    : 'transparent',
                },
              ]}
              onPress={() => setSelectedDateKey(key)}
            >
              <Text style={[styles.dayNumber, { color: theme.textPrimary }]}>{date.getDate()}</Text>
              <View style={styles.dotRow}>
                {logsForDay.slice(0, 4).map((log) => (
                  <View
                    key={log.id}
                    style={[styles.dot, { backgroundColor: getMoodColor(log.mood_emoji) }]}
                  />
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>

      <Modal visible={Boolean(selectedDateKey)} transparent animationType="slide" onRequestClose={() => setSelectedDateKey(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: theme.cardBg, borderColor: theme.border }]}> 
            <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
              {selectedDateKey}
            </Text>
            <ScrollView>
              {selectedDayLogs.length === 0 ? (
                <Text style={[styles.noLogs, { color: theme.textSecondary }]}>No logs on this day.</Text>
              ) : (
                selectedDayLogs.map((log) => (
                  <View key={log.id} style={[styles.dayLogItem, { borderColor: theme.border }]}> 
                    <Text style={[styles.dayLogTitle, { color: theme.textPrimary }]}>{log.title || 'Untitled'}</Text>
                    <Text style={[styles.dayLogContent, { color: theme.textSecondary }]} numberOfLines={2}>
                      {log.content}
                    </Text>
                  </View>
                ))
              )}
            </ScrollView>
            <Pressable style={[styles.closeBtn, { backgroundColor: theme.accent }]} onPress={() => setSelectedDateKey(null)}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 16,
    paddingBottom: 140,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  monthLabel: {
    fontSize: 16,
    fontWeight: '800',
  },
  heatToggle: {
    marginBottom: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heatText: {
    fontSize: 12,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  dayHeader: {
    width: '13.6%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
  },
  cell: {
    width: '13.6%',
    aspectRatio: 1,
  },
  dateCell: {
    borderWidth: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  dayNumber: {
    fontSize: 12,
    fontWeight: '700',
  },
  dotRow: {
    flexDirection: 'row',
    gap: 2,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  modalCard: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    padding: 16,
    maxHeight: '70%',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 12,
  },
  noLogs: {
    fontSize: 13,
  },
  dayLogItem: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  dayLogTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  dayLogContent: {
    fontSize: 12,
    marginTop: 4,
  },
  closeBtn: {
    marginTop: 12,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  closeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
