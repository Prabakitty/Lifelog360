import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
    Alert,
    Animated,
    FlatList,
    Modal,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View
} from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';
import type { SleepLog } from '@/src/database/types';
import { useHybridAuth } from '@/src/hooks/useHybridAuth';
import { useOfflineSync } from '@/src/hooks/useOfflineSync';
import { SleepLogService } from '@/src/services/localTrackerService';

type SleepEntry = {
  id: string;
  date: string;
  hours: number;
  quality: 'poor' | 'okay' | 'good';
  notes: string;
};

const mapSleepLogToEntry = (log: SleepLog): SleepEntry => ({
  id: log.id,
  date: new Date(log.timestamp).toLocaleDateString(),
  hours: log.hours,
  quality: log.quality as 'poor' | 'okay' | 'good',
  notes: log.notes || '',
});

const QUALITY_OPTIONS = [
  { value: 'poor' as const, label: 'Poor', emoji: '😴', color: '#EF4444' },
  { value: 'okay' as const, label: 'Okay', emoji: '😐', color: '#F59E0B' },
  { value: 'good' as const, label: 'Good', emoji: '😊', color: '#10B981' },
];

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 32,
  },
  header: {
    paddingTop: 22,
    paddingBottom: 16,
    gap: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    opacity: 0.6,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 12,
  },
  statCard: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
    opacity: 0.7,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 20,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  listTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  sleepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  sleepItemLeft: {
    flex: 1,
    gap: 4,
  },
  sleepDate: {
    fontSize: 14,
    fontWeight: '600',
  },
  sleepTime: {
    fontSize: 12,
    opacity: 0.7,
  },
  sleepQuality: {
    fontSize: 14,
    marginRight: 8,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 14,
    opacity: 0.6,
    marginTop: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 32,
    maxHeight: '85%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  qualityOptions: {
    flexDirection: 'row',
    gap: 10,
  },
  qualityButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    gap: 4,
  },
  qualityEmoji: {
    fontSize: 24,
  },
  qualityLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 24,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  deleteButton: {
    paddingHorizontal: 10,
  },
});

export default function SleepTrackerScreen() {
  const colorScheme = useColorScheme();
  const { user, isOffline } = useHybridAuth();
  const userId = user?.id;
  const { syncStatus, triggerSync, pullFromCloud } = useOfflineSync();
  const isDark = colorScheme === 'dark';
  const textColor = isDark ? '#F5F5F5' : '#1A1A1A';
  const mutedText = isDark ? '#A0A5B1' : '#6B7280';
  const bgColor = isDark ? '#0F1115' : '#F6F7FB';
  const cardColor = isDark ? '#171A21' : '#FFFFFF';
  const borderColor = isDark ? '#2A2F3A' : '#E3E6EF';
  const accentColor = '#3B82F6';

  const [sleepData, setSleepData] = useState<SleepEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [newHours, setNewHours] = useState('');
  const [newQuality, setNewQuality] = useState<'poor' | 'okay' | 'good'>('good');
  const [newNotes, setNewNotes] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const loadSleepData = async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      // Use local SQLite database (offline-first)
      const logs = await SleepLogService.getAll(userId);
      setSleepData(logs.map(mapSleepLogToEntry));
    } catch {
      Alert.alert('Error', 'Could not load sleep logs.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
    void loadSleepData();
  }, [userId]);

  const addOrUpdateSleep = async () => {
    if (!userId || !newHours) return;

    const hours = parseFloat(newHours);
    if (Number.isNaN(hours) || hours <= 0 || hours > 24) {
      Alert.alert('Invalid input', 'Enter sleep hours between 0 and 24.');
      return;
    }

    setIsSaving(true);
    try {
      if (editingId) {
        // Update existing entry in local SQLite
        await SleepLogService.update(editingId, {
          hours,
          quality: newQuality,
          notes: newNotes,
        });
        setSleepData((prev) =>
          prev.map((item) => (item.id === editingId ? {
            ...item,
            hours,
            quality: newQuality,
            notes: newNotes,
          } : item))
        );
      } else {
        // Create new entry in local SQLite
        const newLog = await SleepLogService.create(userId, {
          hours,
          quality: newQuality,
          notes: newNotes,
        });
        const newEntry = mapSleepLogToEntry(newLog);
        setSleepData((prev) => [newEntry, ...prev]);
      }

      // Trigger sync if online
      triggerSync();

      setNewHours('');
      setNewQuality('good');
      setNewNotes('');
      setEditingId(null);
      setShowModal(false);
    } catch {
      Alert.alert('Save failed', 'Could not save sleep log.');
    } finally {
      setIsSaving(false);
    }
  };

  const deleteSleep = (id: string) => {
    Alert.alert('Delete Sleep Log', 'Are you sure you want to delete this entry?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            // Delete from local SQLite
            await SleepLogService.delete(id);
            setSleepData((prev) => prev.filter((item) => item.id !== id));
            triggerSync();
          } catch {
            Alert.alert('Delete failed', 'Could not delete sleep log.');
          }
        },
      },
    ]);
  };

  const editSleep = (entry: SleepEntry) => {
    setNewHours(entry.hours.toString());
    setNewQuality(entry.quality);
    setNewNotes(entry.notes);
    setEditingId(entry.id);
    setShowModal(true);
  };

  const averageHours = sleepData.length
    ? (sleepData.reduce((sum, item) => sum + item.hours, 0) / sleepData.length).toFixed(1)
    : '0';

  const goodSleepCount = sleepData.filter((item) => item.quality === 'good').length;

  const getQualityColor = (quality: string) => {
    const found = QUALITY_OPTIONS.find((q) => q.value === quality);
    return found?.color || '#6B7280';
  };

  const getQualityEmoji = (quality: string) => {
    const found = QUALITY_OPTIONS.find((q) => q.value === quality);
    return found?.emoji || '😴';
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await pullFromCloud();
      await loadSleepData();
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: bgColor }]}>
      {/* Offline indicator */}
      {isOffline && (
        <View style={{ backgroundColor: '#F59E0B', paddingVertical: 6, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <Ionicons name="cloud-offline" size={16} color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>Offline Mode - Data saved locally</Text>
        </View>
      )}
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              void handleRefresh();
            }}
            tintColor={accentColor}
          />
        }
      >
        <Animated.View style={[styles.header, { opacity: fadeAnim }]}>
          <Text style={[styles.title, { color: textColor }]}>Sleep Tracker</Text>
          <Text style={[styles.subtitle, { color: mutedText }]}>Monitor your sleep quality</Text>
        </Animated.View>

        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: cardColor, borderColor }]}>
            <Text style={[styles.statValue, { color: accentColor }]}>{averageHours}h</Text>
            <Text style={[styles.statLabel, { color: mutedText }]}>Avg Sleep</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: cardColor, borderColor }]}>
            <Text style={[styles.statValue, { color: '#10B981' }]}>{goodSleepCount}</Text>
            <Text style={[styles.statLabel, { color: mutedText }]}>Good Nights</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: cardColor, borderColor }]}>
            <Text style={[styles.statValue, { color: '#F59E0B' }]}>{sleepData.length}</Text>
            <Text style={[styles.statLabel, { color: mutedText }]}>Total Entries</Text>
          </View>
        </View>

        <Pressable
          onPress={() => {
            setEditingId(null);
            setNewHours('');
            setNewQuality('good');
            setNewNotes('');
            setShowModal(true);
          }}
          style={[styles.addButton, { backgroundColor: accentColor }]}
        >
          <Ionicons name="add-circle" size={20} color="#FFFFFF" />
          <Text style={[styles.addButtonText, { color: '#FFFFFF' }]}>Log Sleep</Text>
        </Pressable>

        {sleepData.length > 0 && (
          <Text style={[styles.listTitle, { color: textColor }]}>History</Text>
        )}
        <FlatList
          data={sleepData}
          scrollEnabled={false}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={[styles.sleepItem, { backgroundColor: cardColor, borderColor }]}>
              <Pressable
                style={styles.sleepItemLeft}
                onPress={() => editSleep(item)}
              >
                <Text style={[styles.sleepDate, { color: textColor }]}>{item.date}</Text>
                <Text style={[styles.sleepTime, { color: mutedText }]}>
                  {item.hours}h sleep • {item.notes || 'No notes'}
                </Text>
              </Pressable>
              <Text style={styles.sleepQuality}>{getQualityEmoji(item.quality)}</Text>
              <Pressable
                style={styles.deleteButton}
                onPress={() => deleteSleep(item.id)}
              >
                <Ionicons name="trash-outline" size={18} color="#EF4444" />
              </Pressable>
            </View>
          )}
          ListEmptyComponent={
            <Text style={[styles.emptyText, { color: mutedText }]}>
              {isLoading ? 'Loading sleep entries...' : 'No sleep entries yet'}
            </Text>
          }
        />
      </ScrollView>

      <Modal transparent visible={showModal} animationType="slide">
        <View style={[styles.modalOverlay, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.modalContent, { backgroundColor: cardColor }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalTitle, { color: textColor }]}>
                {editingId ? 'Update Sleep' : 'Log Sleep'}
              </Text>

              <Text style={[styles.label, { color: textColor }]}>Hours Slept</Text>
              <TextInput
                placeholder="e.g., 7.5"
                placeholderTextColor={mutedText}
                value={newHours}
                onChangeText={setNewHours}
                keyboardType="decimal-pad"
                style={[styles.input, { color: textColor, borderColor, backgroundColor: isDark ? '#0F1115' : '#F9FAFB' }]}
              />

              <Text style={[styles.label, { color: textColor }]}>Sleep Quality</Text>
              <View style={styles.qualityOptions}>
                {QUALITY_OPTIONS.map((option) => (
                  <Pressable
                    key={option.value}
                    onPress={() => setNewQuality(option.value)}
                    style={[
                      styles.qualityButton,
                      {
                        borderColor: newQuality === option.value ? option.color : borderColor,
                        backgroundColor: newQuality === option.value ? option.color : 'transparent',
                      },
                    ]}
                  >
                    <Text style={styles.qualityEmoji}>{option.emoji}</Text>
                    <Text
                      style={[
                        styles.qualityLabel,
                        { color: newQuality === option.value ? '#FFFFFF' : textColor },
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={[styles.label, { color: textColor }]}>Notes (Optional)</Text>
              <TextInput
                placeholder="How did you feel?"
                placeholderTextColor={mutedText}
                value={newNotes}
                onChangeText={setNewNotes}
                style={[styles.input, { color: textColor, borderColor, backgroundColor: isDark ? '#0F1115' : '#F9FAFB' }]}
                multiline
              />

              <View style={styles.modalActions}>
                <Pressable
                  onPress={() => setShowModal(false)}
                  style={[styles.actionButton, { borderColor, backgroundColor: 'transparent' }]}
                >
                  <Text style={[styles.actionText, { color: textColor }]}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    void addOrUpdateSleep();
                  }}
                  style={[styles.actionButton, { backgroundColor: accentColor, borderColor: accentColor }]}
                >
                  <Text style={[styles.actionText, { color: '#FFFFFF' }]}>
                    {isSaving ? 'Saving...' : editingId ? 'Update' : 'Add'}
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
