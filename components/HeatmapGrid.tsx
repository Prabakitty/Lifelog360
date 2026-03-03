import { addDays, format, subDays } from 'date-fns';
import React, { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar, type DateData } from 'react-native-calendars';

type Props = {
  completedDates: string[];
  compact?: boolean;
  onPressDate?: (dateKey: string) => void;
};

const baseCell = '#1B2030';

function HeatmapGridBase({ completedDates, compact = false, onPressDate }: Props) {
  const completedSet = useMemo(() => new Set(completedDates), [completedDates]);

  if (compact) {
    const today = new Date();
    const items = Array.from({ length: 30 }).map((_, index) => {
      const date = addDays(subDays(today, 29), index);
      const key = format(date, 'yyyy-MM-dd');
      return { key, done: completedSet.has(key) };
    });

    return (
      <View style={styles.compactWrap}>
        {items.map((item) => (
          <View key={item.key} style={[styles.compactCell, { backgroundColor: item.done ? '#22C55E' : baseCell }]} />
        ))}
      </View>
    );
  }

  const markedDates = useMemo(() => {
    const map: Record<string, { selected: boolean; selectedColor: string }> = {};
    for (const day of completedSet) {
      map[day] = {
        selected: true,
        selectedColor: '#22C55E',
      };
    }
    return map;
  }, [completedSet]);

  return (
    <Calendar
      theme={{
        calendarBackground: '#0E1422',
        dayTextColor: '#E5E7EB',
        monthTextColor: '#F9FAFB',
        textDisabledColor: '#374151',
        arrowColor: '#9CA3AF',
        todayTextColor: '#7DEAFF',
      }}
      markedDates={markedDates}
      onDayPress={(day: DateData) => onPressDate?.(day.dateString)}
      dayComponent={({ date, state }) => {
        if (!date) return null;

        const done = completedSet.has(date.dateString);
        const disabled = state === 'disabled';

        return (
          <Pressable
            onPress={() => onPressDate?.(date.dateString)}
            style={[styles.dayCell, { backgroundColor: done ? '#22C55E33' : '#141A2A' }]}
          >
            <Text style={[styles.dayText, disabled && styles.dayTextDisabled, done && styles.dayTextDone]}>{date.day}</Text>
          </Pressable>
        );
      }}
    />
  );
}

export const HeatmapGrid = memo(HeatmapGridBase);

const styles = StyleSheet.create({
  compactWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  compactCell: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  dayCell: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#212A3D',
  },
  dayText: {
    color: '#E5E7EB',
    fontSize: 13,
    fontWeight: '600',
  },
  dayTextDone: {
    color: '#86EFAC',
  },
  dayTextDisabled: {
    color: '#4B5563',
  },
});
