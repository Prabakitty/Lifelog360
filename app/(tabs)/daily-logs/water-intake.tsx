import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
    Alert,
    Animated,
    FlatList,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import { getApiBaseUrl } from '@/constants/api';
import { useAuthUser } from '@/hooks/use-auth-user';
import { useColorScheme } from '@/hooks/use-color-scheme';

type WaterEntry = {
  id: string;
  time: string;
  amount: number; // in ml
  type: 'water' | 'tea' | 'juice' | 'coffee';
};

type WaterApiRecord = {
  id: string;
  user_id: string;
  amount: number;
  drink_type: 'water' | 'tea' | 'juice' | 'coffee';
  timestamp: number;
};

const API_BASE_URL = getApiBaseUrl();

const WATER_TYPES: Array<{
  value: 'water' | 'tea' | 'juice' | 'coffee';
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}> = [
  { value: 'water' as const, label: 'Water', icon: 'water-outline', color: '#3B82F6' },
  { value: 'tea' as const, label: 'Tea', icon: 'leaf-outline', color: '#10B981' },
  { value: 'juice' as const, label: 'Juice', icon: 'beer-outline', color: '#F59E0B' },
  { value: 'coffee' as const, label: 'Coffee', icon: 'cafe-outline', color: '#92400E' },
];

const goalLiters = 2.5; // Daily goal in liters
const goalMl = goalLiters * 1000; // 2500 ml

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
  progressSection: {
    marginBottom: 24,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  progressLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  progressBar: {
    height: 20,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 10,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  quickAddRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 20,
  },
  quickAddButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  quickAddText: {
    fontSize: 12,
    fontWeight: '600',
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
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 12,
  },
  statCard: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
    opacity: 0.7,
  },
  listTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  waterItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
    gap: 12,
  },
  waterItemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  waterItemInfo: {
    flex: 1,
    gap: 2,
  },
  waterTime: {
    fontSize: 14,
    fontWeight: '600',
  },
  waterAmount: {
    fontSize: 12,
    opacity: 0.7,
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
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  typeButton: {
    flex: 1,
    minWidth: '45%',
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    gap: 6,
  },
  typeIcon: {
    fontSize: 24,
  },
  typeLabel: {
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

export default function WaterIntakeScreen() {
  const colorScheme = useColorScheme();
  const { userId } = useAuthUser();
  const isDark = colorScheme === 'dark';
  const textColor = isDark ? '#F5F5F5' : '#1A1A1A';
  const mutedText = isDark ? '#A0A5B1' : '#6B7280';
  const bgColor = isDark ? '#0F1115' : '#F6F7FB';
  const cardColor = isDark ? '#171A21' : '#FFFFFF';
  const borderColor = isDark ? '#2A2F3A' : '#E3E6EF';
  const accentColor = '#3B82F6';

  const [waterData, setWaterData] = useState<WaterEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [newAmount, setNewAmount] = useState('');
  const [newType, setNewType] = useState<'water' | 'tea' | 'juice' | 'coffee'>('water');
  const [editingId, setEditingId] = useState<string | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const mapApiRecordToWaterEntry = (entry: WaterApiRecord): WaterEntry => ({
    id: entry.id,
    time: new Date(entry.timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    amount: entry.amount,
    type: entry.drink_type,
  });

  const loadWaterData = async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/water-logs?user_id=${encodeURIComponent(userId)}`
      );
      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Failed to load water logs (HTTP ${response.status}): ${errorBody}`);
      }

      const payload: { data: WaterApiRecord[] } = await response.json();
      setWaterData(payload.data.map(mapApiRecordToWaterEntry));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      Alert.alert(
        'Connection error',
        `Could not load water logs from backend.\n\nAPI: ${API_BASE_URL}\n${message}`
      );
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
    void loadWaterData();
  }, [userId]);

  const addOrUpdateWater = async () => {
    if (!userId || !newAmount) return;

    const amount = parseFloat(newAmount);
    if (Number.isNaN(amount) || amount <= 0) {
      Alert.alert('Invalid input', 'Enter a valid water amount in ml.');
      return;
    }

    setIsSaving(true);
    try {
      if (editingId) {
        const response = await fetch(`${API_BASE_URL}/water-logs/${editingId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount,
            drink_type: newType,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to update water log');
        }

        const payload: { data: WaterApiRecord } = await response.json();
        const updatedEntry = mapApiRecordToWaterEntry(payload.data);
        setWaterData((prev) =>
          prev.map((item) => (item.id === updatedEntry.id ? updatedEntry : item))
        );
      } else {
        const response = await fetch(`${API_BASE_URL}/water-logs`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            user_id: userId,
            amount,
            drink_type: newType,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to create water log');
        }

        const payload: { data: WaterApiRecord } = await response.json();
        const newEntry = mapApiRecordToWaterEntry(payload.data);
        setWaterData((prev) => [newEntry, ...prev]);
      }

      setNewAmount('');
      setNewType('water');
      setEditingId(null);
      setShowModal(false);
    } catch {
      Alert.alert('Save failed', 'Could not save water log to backend.');
    } finally {
      setIsSaving(false);
    }
  };

  const deleteWater = (id: string) => {
    Alert.alert('Delete Water Log', 'Are you sure you want to delete this entry?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const response = await fetch(`${API_BASE_URL}/water-logs/${id}`, {
              method: 'DELETE',
            });

            if (!response.ok) {
              throw new Error('Failed to delete water log');
            }

            setWaterData((prev) => prev.filter((item) => item.id !== id));
          } catch {
            Alert.alert('Delete failed', 'Could not delete water log from backend.');
          }
        },
      },
    ]);
  };

  const editWater = (entry: WaterEntry) => {
    setNewAmount(entry.amount.toString());
    setNewType(entry.type);
    setEditingId(entry.id);
    setShowModal(true);
  };

  const quickAdd = async (ml: number) => {
    if (!userId) return;
    try {
      const response = await fetch(`${API_BASE_URL}/water-logs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: userId,
          amount: ml,
          drink_type: 'water',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to quick add water');
      }

      const payload: { data: WaterApiRecord } = await response.json();
      const newEntry = mapApiRecordToWaterEntry(payload.data);
      setWaterData((prev) => [newEntry, ...prev]);
    } catch {
      Alert.alert('Quick add failed', 'Could not add water entry to backend.');
    }
  };

  const totalMl = waterData.reduce((sum, item) => sum + item.amount, 0);
  const progressPercentage = Math.min((totalMl / goalMl) * 100, 100);
  const remaining = Math.max(goalMl - totalMl, 0);
  const glassCount = Math.floor(totalMl / 250);

  const getTypeColor = (type: string) => {
    const found = WATER_TYPES.find((w) => w.value === type);
    return found?.color || '#3B82F6';
  };

  const getTypeIcon = (type: string): keyof typeof Ionicons.glyphMap => {
    const found = WATER_TYPES.find((w) => w.value === type);
    return found?.icon || 'water-outline';
  };

  return (
    <View style={[styles.screen, { backgroundColor: bgColor }]}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.header, { opacity: fadeAnim }]}>
          <Text style={[styles.title, { color: textColor }]}>Water Intake</Text>
          <Text style={[styles.subtitle, { color: mutedText }]}>Stay hydrated daily</Text>
        </Animated.View>

        <View style={[styles.progressSection, { backgroundColor: cardColor, borderColor }]}>
          <Text style={[styles.progressLabel, { color: textColor }]}>
            Today's Goal: {goalLiters}L ({goalMl}ml)
          </Text>
          <View style={[styles.progressBar, { borderColor }]}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${progressPercentage}%`,
                  backgroundColor: progressPercentage === 100 ? '#10B981' : accentColor,
                },
              ]}
            />
          </View>
          <Text style={[styles.progressText, { color: mutedText }]}>
            {totalMl}ml / {goalMl}ml
          </Text>
        </View>

        <View style={styles.quickAddRow}>
          <Pressable
            onPress={() => {
              void quickAdd(250);
            }}
            style={[styles.quickAddButton, { borderColor, backgroundColor: cardColor }]}
          >
            <Ionicons name="add" size={16} color={accentColor} />
            <Text style={[styles.quickAddText, { color: textColor }]}>250ml</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              void quickAdd(500);
            }}
            style={[styles.quickAddButton, { borderColor, backgroundColor: cardColor }]}
          >
            <Ionicons name="add" size={16} color={accentColor} />
            <Text style={[styles.quickAddText, { color: textColor }]}>500ml</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              void quickAdd(750);
            }}
            style={[styles.quickAddButton, { borderColor, backgroundColor: cardColor }]}
          >
            <Ionicons name="add" size={16} color={accentColor} />
            <Text style={[styles.quickAddText, { color: textColor }]}>750ml</Text>
          </Pressable>
        </View>

        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: cardColor, borderColor }]}>
            <Text style={[styles.statValue, { color: accentColor }]}>{glassCount}</Text>
            <Text style={[styles.statLabel, { color: mutedText }]}>Glasses</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: cardColor, borderColor }]}>
            <Text style={[styles.statValue, { color: accentColor }]}>{remaining > 0 ? remaining : 0}ml</Text>
            <Text style={[styles.statLabel, { color: mutedText }]}>Remaining</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: cardColor, borderColor }]}>
            <Text style={[styles.statValue, { color: '#10B981' }]}>{waterData.length}</Text>
            <Text style={[styles.statLabel, { color: mutedText }]}>Entries</Text>
          </View>
        </View>

        <Pressable
          onPress={() => {
            setEditingId(null);
            setNewAmount('');
            setNewType('water');
            setShowModal(true);
          }}
          style={[styles.addButton, { backgroundColor: accentColor }]}
        >
          <Ionicons name="add-circle" size={20} color="#FFFFFF" />
          <Text style={[styles.addButtonText, { color: '#FFFFFF' }]}>Log Water</Text>
        </Pressable>

        {waterData.length > 0 && (
          <Text style={[styles.listTitle, { color: textColor }]}>Today's Log</Text>
        )}
        <FlatList
          data={waterData}
          scrollEnabled={false}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={[styles.waterItem, { backgroundColor: cardColor, borderColor }]}>
              <Pressable onPress={() => editWater(item)} style={styles.waterItemLeft}>
                <Ionicons name={getTypeIcon(item.type)} size={24} color={getTypeColor(item.type)} />
                <View style={styles.waterItemInfo}>
                  <Text style={[styles.waterTime, { color: textColor }]}>{item.time}</Text>
                  <Text style={[styles.waterAmount, { color: mutedText }]}>
                    {item.amount}ml
                  </Text>
                </View>
              </Pressable>
              <Pressable
                style={styles.deleteButton}
                onPress={() => deleteWater(item.id)}
              >
                <Ionicons name="trash-outline" size={18} color="#EF4444" />
              </Pressable>
            </View>
          )}
          ListEmptyComponent={
            <Text style={[styles.emptyText, { color: mutedText }]}>
              {isLoading ? 'Loading water entries...' : 'No water logged yet'}
            </Text>
          }
        />
      </ScrollView>

      <Modal transparent visible={showModal} animationType="slide">
        <View style={[styles.modalOverlay, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.modalContent, { backgroundColor: cardColor }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalTitle, { color: textColor }]}>
                {editingId ? 'Update Water' : 'Log Water'}
              </Text>

              <Text style={[styles.label, { color: textColor }]}>Amount (ml)</Text>
              <TextInput
                placeholder="e.g., 500"
                placeholderTextColor={mutedText}
                value={newAmount}
                onChangeText={setNewAmount}
                keyboardType="number-pad"
                style={[styles.input, { color: textColor, borderColor, backgroundColor: isDark ? '#0F1115' : '#F9FAFB' }]}
              />

              <Text style={[styles.label, { color: textColor }]}>Type</Text>
              <View style={styles.typeGrid}>
                {WATER_TYPES.map((option) => (
                  <Pressable
                    key={option.value}
                    onPress={() => setNewType(option.value)}
                    style={[
                      styles.typeButton,
                      {
                        borderColor: newType === option.value ? option.color : borderColor,
                        backgroundColor:
                          newType === option.value
                            ? option.color
                            : 'transparent',
                      },
                    ]}
                  >
                    <Ionicons
                      name={option.icon}
                      size={24}
                      color={newType === option.value ? '#FFFFFF' : option.color}
                    />
                    <Text
                      style={[
                        styles.typeLabel,
                        { color: newType === option.value ? '#FFFFFF' : textColor },
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.modalActions}>
                <Pressable
                  onPress={() => setShowModal(false)}
                  style={[styles.actionButton, { borderColor, backgroundColor: 'transparent' }]}
                >
                  <Text style={[styles.actionText, { color: textColor }]}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    void addOrUpdateWater();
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
