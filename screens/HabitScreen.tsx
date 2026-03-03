import { Ionicons } from '@expo/vector-icons';
import { addDays, format, startOfWeek } from 'date-fns';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Modal,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import { AddHabitModal } from '@/components/AddHabitModal';
import { HabitCard } from '@/components/HabitCard';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
    type Habit,
    type HabitLog,
    useHabits,
} from '@/hooks/useHabits';
import { isHabitScheduledOnDate } from '@/lib/frequencyEngine';
import { HabitAnalyticsScreen } from '@/screens/HabitAnalyticsScreen';
import { HabitDetailScreen } from '@/screens/HabitDetailScreen';

const toDateKey = (date: Date) => format(date, 'yyyy-MM-dd');

function RingSummary({ percent, isDark }: { percent: number; isDark: boolean }) {
  return (
    <View style={styles.ringWrap}>
      <View style={[styles.ringOuter, isDark ? styles.ringOuterDark : styles.ringOuterLight]}>
        <View style={[styles.ringFill, isDark ? styles.ringFillDark : styles.ringFillLight, { transform: [{ rotate: `${Math.min(percent, 100) * 3.6}deg` }] }]} />
        <View style={[styles.ringInner, isDark ? styles.ringInnerDark : styles.ringInnerLight]}>
          <Text style={[styles.ringValue, isDark ? styles.ringValueDark : styles.ringValueLight]}>{percent}%</Text>
          <Text style={[styles.ringLabel, isDark ? styles.ringLabelDark : styles.ringLabelLight]}>weekly</Text>
        </View>
      </View>
    </View>
  );
}

function DateCircle({ day, date, completed, scheduled, isDark, isSelected }: { day: string; date: string; completed: number; scheduled: number; isDark: boolean; isSelected?: boolean }) {
  const percentage = scheduled === 0 ? 0 : Math.round((completed / scheduled) * 100);
  const isComplete = percentage === 100;
  const circleColor = isComplete ? (isDark ? '#22C55E' : '#10B981') : (isDark ? '#F59E0B' : '#FBBF24');
  const circumference = 2 * Math.PI * 22;
  const offset = circumference * (1 - percentage / 100);

  return (
    <View style={[styles.dateCellWrap, isDark ? styles.dateCellWrapDark : styles.dateCellWrapLight, isSelected && (isDark ? styles.dateCellSelectedDark : styles.dateCellSelectedLight)]}>
      <View style={[styles.dateCellCircle, { borderColor: circleColor, backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }]}>
        <View style={[styles.dateCellInner, { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }]}>
          <Text style={[styles.dateCellLabel, isDark ? styles.dateCellLabelDark : styles.dateCellLabelLight]}>{day}</Text>
          <Text style={[styles.dateCellNum, isDark ? styles.dateCellNumDark : styles.dateCellNumLight]}>{date}</Text>
        </View>
      </View>
      <Text style={[styles.dateCellPercent, { color: circleColor }]}>{percentage}%</Text>
    </View>
  );
}

export function HabitScreen() {
  const {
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
  } = useHabits();

  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [detailHabit, setDetailHabit] = useState<Habit | null>(null);
  const [noteModalHabit, setNoteModalHabit] = useState<Habit | null>(null);
  const [noteText, setNoteText] = useState('');

  const selectedDateKey = toDateKey(selectedDate);
  const isInitialLoading = isLoading && habits.length === 0;
  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });

  const categories = useMemo(() => {
    const set = new Set<string>();
    habits.forEach((habit) => set.add(habit.category ?? 'General'));
    return ['All', ...Array.from(set)];
  }, [habits]);

  const filteredHabits = useMemo(
    () =>
      habits.filter((habit) => {
        if (selectedCategory === 'All') return true;
        return (habit.category ?? 'General') === selectedCategory;
      }),
    [habits, selectedCategory]
  );

  const weekdayItems = useMemo(
    () =>
      Array.from({ length: 7 }).map((_, index) => {
        const date = addDays(weekStart, index);
        const dateKey = toDateKey(date);
        let completedCount = 0;
        let scheduledCount = 0;

        filteredHabits.forEach((habit) => {
          if (isHabitScheduledOnDate({ frequency_type: habit.frequency_type, frequency_data: habit.frequency_data }, date)) {
            scheduledCount += 1;
            const logs = logsByHabit[habit.id] ?? [];
            if (logs.some((log) => log.completed_date === dateKey)) {
              completedCount += 1;
            }
          }
        });

        return {
          label: format(date, 'EEE'),
          day: format(date, 'd'),
          key: dateKey,
          date,
          completed: completedCount,
          scheduled: scheduledCount,
        };
      }),
    [weekStart, filteredHabits, logsByHabit]
  );

  const openNoteModal = (habit: Habit) => {
    const isCompleted = (logsByHabit[habit.id] ?? []).some((item) => item.completed_date === selectedDateKey);
    if (!isCompleted) {
      return;
    }

    const existing = (logsByHabit[habit.id] ?? []).find((item) => item.completed_date === selectedDateKey);
    setNoteText(existing?.note ?? '');
    setNoteModalHabit(habit);
  };

  const saveNote = async () => {
    if (!noteModalHabit) return;
    await addNoteToCompletion(noteModalHabit, selectedDate, noteText.trim());
    setNoteModalHabit(null);
    setNoteText('');
  };

  if (showAnalytics) {
    return (
      <HabitAnalyticsScreen
        habits={habits}
        logsByHabit={logsByHabit}
        metricsByHabit={metricsByHabit}
        weeklyPercent={weeklyCompletionPercent(selectedDate)}
        monthlyPercent={monthlyCompletionPercent(selectedDate)}
        onBack={() => setShowAnalytics(false)}
      />
    );
  }

  if (detailHabit) {
    const logs: HabitLog[] = logsByHabit[detailHabit.id] ?? [];

    return (
      <HabitDetailScreen
        habit={detailHabit}
        logs={logs}
        metrics={metricsByHabit[detailHabit.id] ?? {
          currentStreak: 0,
          bestStreak: 0,
          completionScore: 0,
          totalCompletions: 0,
          completedInRange: 0,
          scheduledInRange: 0,
        }}
        achievements={achievementsByHabit[detailHabit.id] ?? []}
        selectedDateKey={selectedDateKey}
        onBack={() => setDetailHabit(null)}
        onDone={() => completeHabit(detailHabit, selectedDate)}
        onUndo={() => undoHabitCompletion(detailHabit.id, selectedDate)}
        onAddNote={() => openNoteModal(detailHabit)}
      />
    );
  }

  return (
    <View style={[styles.screen, isDark ? styles.screenDark : styles.screenLight]}>
      <View style={[styles.topRow, isDark ? styles.topRowDark : styles.topRowLight]}>
        <View>
          <Text style={[styles.title, isDark ? styles.titleDark : styles.titleLight]}>Habit Tracker</Text>
          <Text style={[styles.dateText, isDark ? styles.dateTextDark : styles.dateTextLight]}>{format(selectedDate, 'EEEE, MMMM d')}</Text>
        </View>
        <View style={styles.rightTop}>
          <RingSummary percent={weeklyCompletionPercent(selectedDate)} isDark={isDark} />
          <Pressable style={[styles.iconButton, isDark ? styles.iconButtonDark : styles.iconButtonLight]} onPress={() => setShowAnalytics(true)}>
            <Ionicons name="settings-outline" size={20} color={isDark ? '#E5E7EB' : '#1F2937'} />
          </Pressable>
          <Pressable style={[styles.iconButton, isDark ? styles.iconButtonDark : styles.iconButtonLight]} onPress={() => setShowAddModal(true)}>
            <Ionicons name="add" size={20} color={isDark ? '#E5E7EB' : '#1F2937'} />
          </Pressable>
        </View>
      </View>

      <FlatList
        data={filteredHabits}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={isLoading && habits.length > 0} onRefresh={() => void loadHabits({ reset: true })} tintColor="#7DEAFF" />}
        ListHeaderComponent={
          <View>
            <View style={styles.weekRow}>
              {weekdayItems.map((item) => (
                <Pressable
                  key={item.key}
                  onPress={() => setSelectedDate(item.date)}
                  style={[styles.weekDayWrapper, selectedDateKey === item.key && (isDark ? styles.weekDayWrapperActiveDark : styles.weekDayWrapperActiveLight)]}
                >
                  <DateCircle
                    day={item.label}
                    date={item.day}
                    completed={item.completed}
                    scheduled={item.scheduled}
                    isDark={isDark}
                  />
                </Pressable>
              ))}
            </View>

            <View style={[styles.filterRow, isDark ? styles.filterRowDark : styles.filterRowLight]}>
              {categories.map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setSelectedCategory(item)}
                  style={[styles.filterChip, selectedCategory === item && (isDark ? styles.filterChipActiveDark : styles.filterChipActiveLight)]}
                >
                  <Text style={[styles.filterChipText, selectedCategory === item && (isDark ? styles.filterChipTextActiveDark : styles.filterChipTextActiveLight)]}>{item}</Text>
                </Pressable>
              ))}
            </View>

            {motivationMessage ? <Text style={[styles.motivation, isDark ? styles.motivationDark : styles.motivationLight]}>{motivationMessage}</Text> : null}
          </View>
        }
        renderItem={({ item }) => {
          const logs = logsByHabit[item.id] ?? [];
          const completedDates = logs.map((entry) => entry.completed_date);
          const isDone = completedDates.includes(selectedDateKey);

          return (
            <HabitCard
              habit={item}
              metrics={metricsByHabit[item.id] ?? {
                currentStreak: 0,
                bestStreak: 0,
                completionScore: 0,
                totalCompletions: 0,
                completedInRange: 0,
                scheduledInRange: 0,
              }}
              completedDates={completedDates}
              isDoneForSelectedDate={isDone}
              onDone={() => completeHabit(item, selectedDate)}
              onUndo={() => undoHabitCompletion(item.id, selectedDate)}
              onAddNote={() => openNoteModal(item)}
              onOpenDetail={() => setDetailHabit(item)}
              isDark={isDark}
            />
          );
        }}
        onEndReached={() => {
          if (hasMore && !isLoadingMore) {
            void loadHabits();
          }
        }}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          isInitialLoading ? (
            <View style={styles.centerLoaderWrap}>
              <ActivityIndicator size="large" color="#7DEAFF" />
            </View>
          ) : (
            <Text style={[styles.empty, isDark ? styles.emptyDark : styles.emptyLight]}>No habits yet. Tap + to create your first one.</Text>
          )
        }
        ListFooterComponent={isLoadingMore ? <Text style={[styles.footerLoading, isDark ? styles.footerLoadingDark : styles.footerLoadingLight]}>Loading more habits...</Text> : null}
        contentContainerStyle={styles.listContent}
      />

      <AddHabitModal visible={showAddModal} onClose={() => setShowAddModal(false)} onSave={createHabit} isDark={isDark} />

      <Modal visible={Boolean(noteModalHabit)} transparent animationType="fade" onRequestClose={() => setNoteModalHabit(null)}>
        <View style={[styles.modalOverlay, isDark ? styles.modalOverlayDark : styles.modalOverlayLight]}>
          <View style={[styles.noteCard, isDark ? styles.noteCardDark : styles.noteCardLight]}>
            <Text style={[styles.noteTitle, isDark ? styles.noteTitleDark : styles.noteTitleLight]}>Quick Note</Text>
            <TextInput
              multiline
              value={noteText}
              onChangeText={setNoteText}
              style={[styles.noteInput, isDark ? styles.noteInputDark : styles.noteInputLight]}
              placeholder="Add reflection for this completion"
              placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
            />
            <View style={styles.noteActions}>
              <Pressable style={[styles.noteCancel, isDark ? styles.noteCancelDark : styles.noteCancelLight]} onPress={() => setNoteModalHabit(null)}>
                <Text style={[styles.noteCancelText, isDark ? styles.noteCancelTextDark : styles.noteCancelTextLight]}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.noteSave, isDark ? styles.noteSaveDark : styles.noteSaveLight]} onPress={() => void saveNote()}>
                <Text style={[styles.noteSaveText, isDark ? styles.noteSaveTextDark : styles.noteSaveTextLight]}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  screenDark: {
    backgroundColor: '#060B14',
  },
  screenLight: {
    backgroundColor: '#FFFFFF',
  },
  topRow: {
    paddingTop: 16,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topRowDark: {
    backgroundColor: '#060B14',
  },
  topRowLight: {
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
  },
  titleDark: {
    color: '#F9FAFB',
  },
  titleLight: {
    color: '#0F172A',
  },
  dateText: {
    marginTop: 2,
  },
  dateTextDark: {
    color: '#94A3B8',
  },
  dateTextLight: {
    color: '#6B7280',
  },
  rightTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonDark: {
    borderColor: '#2B364B',
    backgroundColor: '#0F172A',
  },
  iconButtonLight: {
    borderColor: '#D1D5DB',
    backgroundColor: '#F3F4F6',
  },
  ringWrap: {
    marginRight: 2,
  },
  ringOuter: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  ringOuterDark: {
    backgroundColor: '#111827',
    borderColor: '#2A344A',
  },
  ringOuterLight: {
    backgroundColor: '#F3F4F6',
    borderColor: '#D1D5DB',
  },
  ringFill: {
    position: 'absolute',
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 8,
    borderColor: '#22C55E',
  },
  ringFillDark: {
    borderRightColor: '#1F2937',
    borderBottomColor: '#1F2937',
  },
  ringFillLight: {
    borderRightColor: '#E5E7EB',
    borderBottomColor: '#E5E7EB',
  },
  ringInner: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringInnerDark: {
    backgroundColor: '#0D1422',
  },
  ringInnerLight: {
    backgroundColor: '#FFFFFF',
  },
  ringValue: {
    fontSize: 12,
    fontWeight: '800',
  },
  ringValueDark: {
    color: '#E5E7EB',
  },
  ringValueLight: {
    color: '#1F2937',
  },
  ringLabel: {
    fontSize: 9,
    marginTop: -1,
  },
  ringLabelDark: {
    color: '#64748B',
  },
  ringLabelLight: {
    color: '#9CA3AF',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 140,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    marginBottom: 10,
  },
  weekDay: {
    width: '13.5%',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1F2937',
    alignItems: 'center',
    paddingVertical: 8,
    backgroundColor: '#0F172A',
  },
  weekDayActive: {
    borderColor: '#22C55E',
    backgroundColor: '#10251A',
  },
  weekLabel: {
    color: '#9CA3AF',
    fontSize: 11,
  },
  weekDayNum: {
    color: '#E5E7EB',
    fontWeight: '700',
    marginTop: 1,
  },
  weekTextActive: {
    color: '#86EFAC',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  filterRowDark: {},
  filterRowLight: {},
  filterChip: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  filterChipActiveDark: {
    borderColor: '#22C55E',
    backgroundColor: '#22C55E22',
  },
  filterChipActiveLight: {
    borderColor: '#10B981',
    backgroundColor: '#D1FAE522',
  },
  filterChipText: {
    color: '#9CA3AF',
    fontSize: 12,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#86EFAC',
  },
  motivation: {
    marginBottom: 10,
    fontWeight: '600',
  },
  motivationDark: {
    color: '#7DEAFF',
  },
  motivationLight: {
    color: '#0891B2',
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
  },
  emptyDark: {
    color: '#64748B',
  },
  emptyLight: {
    color: '#9CA3AF',
  },
  centerLoaderWrap: {
    marginTop: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerLoading: {
    textAlign: 'center',
    marginTop: 12,
  },
  footerLoadingDark: {
    color: '#64748B',
  },
  footerLoadingLight: {
    color: '#9CA3AF',
  },
  modalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalOverlayDark: {
    backgroundColor: '#000000AA',
  },
  modalOverlayLight: {
    backgroundColor: '#00000080',
  },
  noteCard: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  noteCardDark: {
    borderColor: '#2B364B',
    backgroundColor: '#0E1422',
  },
  noteCardLight: {
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  noteTitle: {
    fontWeight: '800',
    fontSize: 17,
  },
  noteTitleDark: {
    color: '#F9FAFB',
  },
  noteTitleLight: {
    color: '#0F172A',
  },
  noteInput: {
    marginTop: 10,
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 86,
    padding: 10,
    textAlignVertical: 'top',
  },
  noteInputDark: {
    borderColor: '#263248',
    backgroundColor: '#111B2E',
    color: '#F9FAFB',
  },
  noteInputLight: {
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
    color: '#0F172A',
  },
  noteActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  noteCancel: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  noteCancelDark: {
    borderColor: '#2B364B',
  },
  noteCancelLight: {
    borderColor: '#D1D5DB',
  },
  noteCancelText: {
    fontWeight: '700',
  },
  noteCancelTextDark: {
    color: '#9CA3AF',
  },
  noteCancelTextLight: {
    color: '#4B5563',
  },
  noteSave: {
    flex: 1,
    borderRadius: 10,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  noteSaveDark: {},
  noteSaveLight: {},
  noteSaveText: {
    color: '#052E16',
    fontWeight: '800',
  },
  noteSaveTextDark: {},
  noteSaveTextLight: {},
  weekDayDisabled: {
    opacity: 0.4,
  },
  weekLabelDisabled: {
    color: '#4B5563',
  },
  noteSaveDisabled: {
    opacity: 0.5,
    backgroundColor: '#6B7280',
  },
  noteSaveTextDisabled: {
    color: '#9CA3AF',
  },
  noteFutureWarning: {
    color: '#F59E0B',
    fontSize: 11,
    marginTop: 8,
    marginBottom: -4,
  },
  dateCellWrap: {
    alignItems: 'center',
    gap: 4,
  },
  dateCellWrapDark: {},
  dateCellWrapLight: {},
  dateCellSelectedDark: {},
  dateCellSelectedLight: {},
  dateCellCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCellInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCellLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  dateCellLabelDark: {
    color: '#9CA3AF',
  },
  dateCellLabelLight: {
    color: '#6B7280',
  },
  dateCellNum: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  dateCellNumDark: {
    color: '#E5E7EB',
  },
  dateCellNumLight: {
    color: '#1F2937',
  },
  dateCellPercent: {
    fontSize: 11,
    fontWeight: '600',
  },
  dateCellPercentDark: {
    color: '#9CA3AF',
  },
  dateCellPercentLight: {
    color: '#6B7280',
  },});