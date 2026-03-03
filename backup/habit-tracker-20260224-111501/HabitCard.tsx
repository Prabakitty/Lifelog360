import React from 'react';
import { View, Text, Pressable, Animated, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';
import { Habit, HabitLog } from './types';

interface HabitCardProps {
  habit: Habit;
  logs: HabitLog[];
  onSwipeComplete: () => void;
  isCompleted: boolean;
}

export const HabitCard: React.FC<HabitCardProps> = ({ habit, logs, onSwipeComplete, isCompleted }) => {
  // Heatmap: last 14 days
  const heatmap = Array(14)
    .fill(null)
    .map((_, i) => {
      const day = new Date();
      day.setDate(day.getDate() - (13 - i));
      const log = logs.find(l => l.date === day.toISOString().slice(0, 10));
      return log?.status === 'completed' ? habit.color : '#222';
    });

  // Swipe animation
  const swipeAnim = React.useRef(new Animated.Value(0)).current;
  const [showConfetti, setShowConfetti] = React.useState(false);

  const handleSwipe = () => {
    Animated.timing(swipeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start(() => {
      setShowConfetti(true);
      onSwipeComplete();
      setTimeout(() => setShowConfetti(false), 1200);
      swipeAnim.setValue(0);
    });
  };

  return (
    <View style={[styles.card, { borderColor: habit.color }]}> 
      <View style={styles.header}>
        <Ionicons name={habit.icon as any} size={28} color={habit.color} style={styles.icon} />
        <Text style={styles.title}>{habit.title}</Text>
        <Text style={styles.streak}>Streak: {logs.filter(l => l.status === 'completed').length} days</Text>
      </View>
      <View style={styles.heatmapWrap}>
        {heatmap.map((color, idx) => (
          <View key={idx} style={[styles.heatDot, { backgroundColor: color }]} />
        ))}
      </View>
      <Pressable style={[styles.swipeBtn, isCompleted && { backgroundColor: habit.color }]} onPress={handleSwipe}>
        <Text style={styles.swipeText}>{isCompleted ? 'Completed' : 'Swipe to Complete'}</Text>
      </Pressable>
      {showConfetti && (
        <LottieView source={require('./confetti.json')} autoPlay loop={false} style={styles.confetti} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#111',
    borderRadius: 18,
    borderWidth: 2,
    marginBottom: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  icon: {
    marginRight: 12,
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
  },
  streak: {
    color: '#FFD600',
    fontSize: 14,
    fontWeight: '600',
  },
  heatmapWrap: {
    flexDirection: 'row',
    marginVertical: 8,
  },
  heatDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginHorizontal: 2,
  },
  swipeBtn: {
    backgroundColor: '#222',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  swipeText: {
    color: '#FFD600',
    fontWeight: '700',
    fontSize: 16,
  },
  confetti: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 120,
  },
});
