import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { useSelector } from 'react-redux';
import { selectMoodColor } from '../state/dailyLogsSelectors';
import { DailyLog } from '../types/dailyLog.types';

interface DailyLogCardProps {
  log: DailyLog;
  onPress: () => void;
}

const DailyLogCard: React.FC<DailyLogCardProps> = ({ log, onPress }) => {
  const moodColor = useSelector(selectMoodColor(log.mood));

  return (
    <View style={styles.card} onTouchEnd={onPress}>
      <View style={[styles.moodIndicator, { backgroundColor: moodColor }]} />
      <Text style={styles.title}>{log.title}</Text>
      <Text style={styles.description}>{log.description}</Text>
      {log.image && <Image source={{ uri: log.image }} style={styles.image} />}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  moodIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  description: {
    fontSize: 14,
    color: '#666',
  },
  image: {
    width: '100%',
    height: 150,
    borderRadius: 8,
    marginTop: 8,
  },
});

export default DailyLogCard;