import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';
import type { LocalMoodLog } from '@/src/database/types';
import { useHybridAuth } from '@/src/hooks/useHybridAuth';
import { useOfflineSync } from '@/src/hooks/useOfflineSync';
import { createMoodLog, getMoodLogs } from '@/src/services/localTrackerService';

type MoodEntry = {
  id: string;
  mood: string;
  emoji: string;
  note: string;
  date: string;
  timestamp: number;
};

const MOODS = [
  { emoji: '😊', label: 'Happy', color: '#10B981' },
  { emoji: '😔', label: 'Sad', color: '#3B82F6' },
  { emoji: '😡', label: 'Angry', color: '#EF4444' },
  { emoji: '😰', label: 'Anxious', color: '#F59E0B' },
  { emoji: '😌', label: 'Calm', color: '#8B5CF6' },
  { emoji: '🤩', label: 'Excited', color: '#EC4899' },
];

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  moodSelector: {
    padding: 20,
  },
  selectorTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
  },
  moodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  moodButton: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  moodEmoji: {
    fontSize: 32,
    marginBottom: 4,
  },
  moodLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  noteInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    height: 80,
    textAlignVertical: 'top',
    marginTop: 16,
  },
  saveButton: {
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  historySection: {
    flex: 1,
    paddingHorizontal: 20,
  },
  historyTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 20,
    marginBottom: 12,
  },
  historyCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  historyEmoji: {
    fontSize: 28,
  },
  historyContent: {
    flex: 1,
  },
  historyMood: {
    fontSize: 16,
    fontWeight: '600',
  },
  historyNote: {
    fontSize: 13,
    opacity: 0.7,
    marginTop: 4,
  },
  historyDate: {
    fontSize: 11,
    opacity: 0.6,
    marginTop: 4,
  },
  emptyText: {
    textAlign: 'center',
    opacity: 0.6,
    marginTop: 20,
  },
});

export default function MoodTrackerScreen() {
  const colorScheme = useColorScheme();
  const { user, isOffline } = useHybridAuth();
  const userId = user?.id;
  const { triggerSync, pullFromCloud } = useOfflineSync();
  const isDark = colorScheme === 'dark';
  const textColor = isDark ? '#F5F5F5' : '#1A1A1A';
  const bgColor = isDark ? '#0E0F12' : '#F6F7FB';
  const cardColor = isDark ? '#16181E' : '#FFFFFF';
  const borderColor = isDark ? '#262A33' : '#E3E6EF';

  const [selectedMood, setSelectedMood] = useState<typeof MOODS[0] | null>(null);
  const [note, setNote] = useState('');
  const [moodHistory, setMoodHistory] = useState<MoodEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const mapLocalLogToMoodEntry = (record: LocalMoodLog): MoodEntry => ({
    id: record.id,
    mood: record.mood,
    emoji: record.emoji,
    note: record.note,
    timestamp: record.timestamp,
    date: formatDate(record.timestamp),
  });

  const loadMoodHistory = async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      const logs = await getMoodLogs(userId);
      setMoodHistory(logs.map(mapLocalLogToMoodEntry));
    } catch {
      Alert.alert('Error', 'Could not load mood logs.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadMoodHistory();
  }, [userId]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await pullFromCloud();
      await loadMoodHistory();
    } finally {
      setIsRefreshing(false);
    }
  };

  const saveMood = async () => {
    if (!userId || !selectedMood) return;

    setIsSaving(true);
    try {
      const newLog = await createMoodLog({
        user_id: userId,
        mood: selectedMood.label,
        emoji: selectedMood.emoji,
        note: note.trim(),
      });
      const newEntry = mapLocalLogToMoodEntry(newLog);
      setMoodHistory((prev) => [newEntry, ...prev]);
      setSelectedMood(null);
      setNote('');
      triggerSync();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      Alert.alert('Save failed', `Could not save mood.\n${message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const renderHistoryCard = ({ item }: { item: MoodEntry }) => (
    <View style={[styles.historyCard, { backgroundColor: cardColor, borderColor }]}>
      <Text style={styles.historyEmoji}>{item.emoji}</Text>
      <View style={styles.historyContent}>
        <Text style={[styles.historyMood, { color: textColor }]}>{item.mood}</Text>
        {item.note ? (
          <Text style={[styles.historyNote, { color: textColor }]}>{item.note}</Text>
        ) : null}
        <Text style={[styles.historyDate, { color: textColor }]}>{item.date}</Text>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      {isOffline && (
        <View style={{ backgroundColor: '#F59E0B', paddingVertical: 6, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <Ionicons name="cloud-offline" size={16} color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>Offline Mode - Data saved locally</Text>
        </View>
      )}
      <View style={[styles.header, { borderBottomColor: borderColor }]}>
        <Text style={[styles.headerTitle, { color: textColor }]}>How are you feeling?</Text>
      </View>

      <View style={styles.moodSelector}>
        <Text style={[styles.selectorTitle, { color: textColor }]}>Select your mood</Text>
        <View style={styles.moodGrid}>
          {MOODS.map((mood) => (
            <Pressable
              key={mood.label}
              style={[
                styles.moodButton,
                {
                  backgroundColor: selectedMood?.label === mood.label ? mood.color : cardColor,
                  borderColor: selectedMood?.label === mood.label ? mood.color : borderColor,
                },
              ]}
              onPress={() => setSelectedMood(mood)}
            >
              <Text style={styles.moodEmoji}>{mood.emoji}</Text>
              <Text
                style={[
                  styles.moodLabel,
                  {
                    color: selectedMood?.label === mood.label ? '#FFFFFF' : textColor,
                  },
                ]}
              >
                {mood.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {selectedMood && (
          <>
            <TextInput
              style={[styles.noteInput, { color: textColor, borderColor }]}
              placeholder="Add a note (optional)..."
              placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
              value={note}
              onChangeText={setNote}
              multiline
            />
            <Pressable
              style={[styles.saveButton, { backgroundColor: selectedMood.color }]}
              onPress={() => {
                void saveMood();
              }}
            >
              <Text style={styles.saveButtonText}>{isSaving ? 'Saving...' : 'Save Mood'}</Text>
            </Pressable>
          </>
        )}
      </View>

      <View style={styles.historySection}>
        <Text style={[styles.historyTitle, { color: textColor }]}>Mood History</Text>
        {isLoading ? (
          <Text style={[styles.emptyText, { color: textColor }]}>Loading mood entries...</Text>
        ) : moodHistory.length === 0 ? (
          <Text style={[styles.emptyText, { color: textColor }]}>
            No mood entries yet. Start tracking!
          </Text>
        ) : (
          <FlatList
            data={moodHistory}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => {
                  void handleRefresh();
                }}
                tintColor={isDark ? '#FFFFFF' : '#1A1A1A'}
              />
            }
            renderItem={renderHistoryCard}
            keyExtractor={(item) => item.id}
          />
        )}
      </View>
    </View>
  );
}
