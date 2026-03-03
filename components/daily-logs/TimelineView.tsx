import React, { useMemo } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';

import type { DailyLog } from '@/store/daily-logs-slice';

import { LogCard } from './LogCard';
import { DailyLogsTheme } from './types';

type TimelineViewProps = {
  logs: DailyLog[];
  theme: DailyLogsTheme;
  onEdit: (log: DailyLog) => void;
  onDelete: (log: DailyLog) => void;
  onTogglePin: (log: DailyLog) => void;
  onToggleLock: (log: DailyLog) => void;
};

export function TimelineView({
  logs,
  theme,
  onEdit,
  onDelete,
  onTogglePin,
  onToggleLock,
}: TimelineViewProps) {
  const sections = useMemo(() => {
    const grouped = logs.reduce<Record<string, DailyLog[]>>((acc, log) => {
      const label = new Date(log.timestamp).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      if (!acc[label]) {
        acc[label] = [];
      }
      acc[label].push(log);
      return acc;
    }, {});

    return Object.entries(grouped).map(([title, data]) => ({ title, data }));
  }, [logs]);

  return (
    <SectionList
      sections={sections}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.content}
      renderSectionHeader={({ section }) => (
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{section.title}</Text>
        </View>
      )}
      renderItem={({ item }) => (
        <LogCard
          log={item}
          theme={theme}
          onEdit={onEdit}
          onDelete={onDelete}
          onTogglePin={onTogglePin}
          onToggleLock={onToggleLock}
        />
      )}
      stickySectionHeadersEnabled={false}
      ListEmptyComponent={
        <View style={styles.emptyWrap}>
          <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>No logs yet</Text>
          <Text style={[styles.emptyDesc, { color: theme.textSecondary }]}>Tap + to create your first premium log.</Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingBottom: 140,
  },
  sectionHeader: {
    paddingTop: 8,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  emptyDesc: {
    marginTop: 8,
    fontSize: 13,
  },
});
