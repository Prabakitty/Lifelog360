import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Habit, HabitLog } from './types';
import { HabitCard } from './HabitCard';

// Dummy data for illustration
const habits: Habit[] = [];
const habitLogs: HabitLog[] = [];

export const HabitListScreen: React.FC = () => {
  // Week days
  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const todayIdx = new Date().getDay();

  return (
    <View style={styles.screen}>
      {/* Header: Week Calendar Strip */}
      <View style={styles.calendarStrip}>
        {weekDays.map((day, idx) => (
          <View key={day} style={[styles.dayBubble, idx === todayIdx && styles.activeDay]}>
            <Text style={styles.dayText}>{day}</Text>
          </View>
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.listContent}>
        {habits.map(habit => (
          <HabitCard
            key={habit.id}
            habit={habit}
            logs={habitLogs.filter(l => l.habit_id === habit.id)}
            onSwipeComplete={() => {}}
            isCompleted={false}
          />
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000',
    paddingTop: 32,
  },
  calendarStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginBottom: 16,
  },
  dayBubble: {
    backgroundColor: '#222',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginHorizontal: 2,
  },
  activeDay: {
    backgroundColor: '#FFD600',
  },
  dayText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
});
