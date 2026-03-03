import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AddLogBottomSheet } from '@/components/daily-logs/AddLogBottomSheet';
import { CalendarView } from '@/components/daily-logs/CalendarView';
import { StoryArchiveView } from '@/components/daily-logs/StoryArchiveView';
import { TimelineView } from '@/components/daily-logs/TimelineView';
import { buildTheme, DailyLogFormValues } from '@/components/daily-logs/types';
import { useAuthUser } from '@/hooks/use-auth-user';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { RootState } from '@/store';
import {
    createDailyLog,
    DailyLog,
    DailyLogInput,
    DailyLogView,
    deleteDailyLog,
    fetchDailyLogs,
    restoreDeletedLog,
    setView,
    updateDailyLog,
} from '@/store/daily-logs-slice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

export default function PremiumDailyLogsScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const theme = useMemo(() => buildTheme(isDark), [isDark]);

  const dispatch = useAppDispatch();
  const { userId } = useAuthUser();

  const dailyLogsState = useAppSelector((state: RootState) => state.dailyLogs);
  const logs = (dailyLogsState as any).logs as DailyLog[];
  const status = (dailyLogsState as any).status as 'idle' | 'loading' | 'saving' | 'failed';
  const activeView = (dailyLogsState as any).activeView as DailyLogView;

  const [sheetVisible, setSheetVisible] = useState(false);
  const [editingLog, setEditingLog] = useState<DailyLogFormValues | null>(null);

  useEffect(() => {
    if (!userId) {
      return;
    }
    dispatch(fetchDailyLogs(userId));
  }, [dispatch, userId]);

  const handleSave = async (input: DailyLogInput) => {
    if (!userId) {
      return;
    }

    try {
      if (editingLog) {
        await dispatch(
          updateDailyLog({
            id: (editingLog as any).id,
            input,
          }),
        ).unwrap();
      } else {
        await dispatch(createDailyLog(input)).unwrap();
      }
      setSheetVisible(false);
      setEditingLog(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save';
      Alert.alert('Save Error', message);
    }
  };

  const handleEdit = useCallback((log: DailyLog) => {
    setEditingLog({
      title: log.title,
      content: log.content,
      mood_emoji: log.mood_emoji,
      tags: log.tags,
      images: log.images,
    } as any);
    setSheetVisible(true);
  }, []);

  const handleDelete = useCallback(
    (log: DailyLog) => {
      Alert.alert('Delete Log', 'This action cannot be undone.', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await dispatch(deleteDailyLog(log.id)).unwrap();
              Alert.alert('Deleted', '', [
                {
                  text: 'OK',
                },
                {
                  text: 'Undo',
                  onPress: () => dispatch(restoreDeletedLog(log)),
                },
              ]);
            } catch (error) {
              Alert.alert('Error', 'Failed to delete log');
            }
          },
        },
      ]);
    },
    [dispatch],
  );

  const handleTogglePin = useCallback(
    async (log: DailyLog) => {
      await dispatch(
        updateDailyLog({
          id: log.id,
          input: {
            user_id: log.user_id,
            title: log.title,
            content: log.content,
            mood_emoji: log.mood_emoji,
            tags: log.tags,
            images: log.images,
            pinned: !log.pinned,
          },
        }),
      );
    },
    [dispatch],
  );

  const handleToggleLock = useCallback(
    async (log: DailyLog) => {
      Alert.alert('Premium Feature', 'Biometric lock coming soon.');
    },
    [],
  );

  const toggleView = (view: DailyLogView) => {
    dispatch(setView(view));
  };

  const renderActiveView = () => {
    switch (activeView) {
      case 'calendar':
        return <CalendarView logs={logs} theme={theme} />;
      case 'stories':
        return <StoryArchiveView logs={logs} theme={theme} />;
      case 'timeline':
      default:
        return (
          <TimelineView
            logs={logs}
            theme={theme}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onTogglePin={handleTogglePin}
            onToggleLock={handleToggleLock}
          />
        );
    }
  };

  return (
    <GestureHandlerRootView style={[styles.screen, { backgroundColor: theme.screenBg }]}>
      <View style={[styles.headerWrap, { borderColor: theme.border }]}>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>Daily Logs</Text>
        <View style={styles.viewToggle}>
          {(['timeline', 'calendar', 'stories'] as DailyLogView[]).map((view) => {
            const active = activeView === view;
            let icon: any = 'list';
            if (view === 'calendar') {
              icon = 'calendar-outline';
            }
            if (view === 'stories') {
              icon = 'play-circle-outline';
            }

            return (
              <Pressable
                key={view}
                style={[
                  styles.viewBtn,
                  {
                    backgroundColor: active ? theme.accent : 'transparent',
                  },
                ]}
                onPress={() => toggleView(view)}
              >
                <Ionicons name={icon} size={16} color={active ? '#FFFFFF' : theme.textPrimary} />
              </Pressable>
            );
          })}
        </View>
      </View>

      {status === 'loading' ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={theme.accent} />
        </View>
      ) : (
        renderActiveView()
      )}

      <Pressable
        style={[styles.fab, { backgroundColor: theme.accent }]}
        onPress={() => {
          setEditingLog(null);
          setSheetVisible(true);
        }}
      >
        <Ionicons name="add" size={26} color="#FFFFFF" />
      </Pressable>

      <AddLogBottomSheet
        visible={sheetVisible}
        isSaving={status === 'saving'}
        theme={theme}
        userId={userId}
        editing={editingLog}
        onClose={() => {
          setSheetVisible(false);
          setEditingLog(null);
        }}
        onSave={handleSave}
      />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  headerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
  },
  viewToggle: {
    flexDirection: 'row',
    gap: 8,
  },
  viewBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 100,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 8,
  },
});
