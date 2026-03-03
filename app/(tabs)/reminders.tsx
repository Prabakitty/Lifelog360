import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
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

import { useColorScheme } from '@/hooks/use-color-scheme';

type Reminder = {
  id: string;
  title: string;
  description: string;
  time: string;
  date: string;
  priority: 'low' | 'medium' | 'high';
  category: 'work' | 'personal' | 'health' | 'other';
  completed: boolean;
};

const PRIORITY_OPTIONS = [
  { value: 'low' as const, label: 'Low', icon: '🔵', color: '#3B82F6' },
  { value: 'medium' as const, label: 'Medium', icon: '🟡', color: '#F59E0B' },
  { value: 'high' as const, label: 'High', icon: '🔴', color: '#EF4444' },
];

const CATEGORY_OPTIONS = [
  { value: 'work' as const, label: 'Work', icon: 'briefcase-outline', color: '#3B82F6' },
  { value: 'personal' as const, label: 'Personal', icon: 'person-outline', color: '#8B5CF6' },
  { value: 'health' as const, label: 'Health', icon: 'heart-outline', color: '#EF4444' },
  { value: 'other' as const, label: 'Other', icon: 'ellipsis-horizontal-outline', color: '#6B7280' },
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
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    opacity: 0.6,
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 10,
  },
  statBadge: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 2,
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
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  reminderItem: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
    gap: 12,
    alignItems: 'center',
  },
  reminderLeft: {
    flex: 1,
    gap: 4,
  },
  reminderTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  reminderTime: {
    fontSize: 12,
    opacity: 0.6,
  },
  reminderDescription: {
    fontSize: 12,
    opacity: 0.7,
    marginTop: 2,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignItems: 'center',
  },
  priorityText: {
    fontSize: 11,
    fontWeight: '600',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButton: {
    padding: 6,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 14,
    opacity: 0.6,
    marginTop: 24,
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
    maxHeight: '90%',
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
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  categoryButton: {
    flex: 1,
    minWidth: '45%',
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    gap: 6,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 10,
  },
  priorityButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    gap: 2,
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
  completedReminder: {
    opacity: 0.5,
  },
});

export default function RemindersScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const textColor = isDark ? '#F5F5F5' : '#1A1A1A';
  const mutedText = isDark ? '#A0A5B1' : '#6B7280';
  const bgColor = isDark ? '#0F1115' : '#F6F7FB';
  const cardColor = isDark ? '#171A21' : '#FFFFFF';
  const borderColor = isDark ? '#2A2F3A' : '#E3E6EF';
  const accentColor = '#3B82F6';

  const [reminders, setReminders] = useState<Reminder[]>([
    {
      id: '1',
      title: 'Team Meeting',
      description: 'Discuss Q1 roadmap',
      time: '10:30 AM',
      date: 'Today',
      priority: 'high',
      category: 'work',
      completed: false,
    },
    {
      id: '2',
      title: 'Gym Session',
      description: '1 hour workout',
      time: '6:00 PM',
      date: 'Today',
      priority: 'medium',
      category: 'health',
      completed: false,
    },
    {
      id: '3',
      title: 'Call Mom',
      description: 'Weekly check-in',
      time: '7:00 PM',
      date: 'Tomorrow',
      priority: 'medium',
      category: 'personal',
      completed: false,
    },
    {
      id: '4',
      title: 'Project Submission',
      description: 'Final deadline',
      time: '11:59 PM',
      date: 'Tomorrow',
      priority: 'high',
      category: 'work',
      completed: false,
    },
  ]);

  const [showModal, setShowModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newDate, setNewDate] = useState('Today');
  const [newPriority, setNewPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [newCategory, setNewCategory] = useState<'work' | 'personal' | 'health' | 'other'>('personal');

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, []);

  const addReminder = () => {
    if (!newTitle || !newTime) return;

    const reminder: Reminder = {
      id: Date.now().toString(),
      title: newTitle,
      description: newDescription,
      time: newTime,
      date: newDate,
      priority: newPriority,
      category: newCategory,
      completed: false,
    };

    setReminders((prev) => [reminder, ...prev]);
    setNewTitle('');
    setNewDescription('');
    setNewTime('');
    setNewDate('Today');
    setNewPriority('medium');
    setNewCategory('personal');
    setShowModal(false);
  };

  const toggleReminder = (id: string) => {
    setReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r))
    );
  };

  const deleteReminder = (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
  };

  const totalReminders = reminders.length;
  const completedCount = reminders.filter((r) => r.completed).length;
  const pendingCount = totalReminders - completedCount;
  const highPriorityCount = reminders.filter((r) => r.priority === 'high' && !r.completed).length;

  const getPriorityColor = (priority: string) => {
    const found = PRIORITY_OPTIONS.find((p) => p.value === priority);
    return found?.color || '#6B7280';
  };

  const getCategoryIcon = (category: string) => {
    const found = CATEGORY_OPTIONS.find((c) => c.value === category);
    return found?.icon || 'ellipsis-horizontal-outline';
  };

  const sortedReminders = [...reminders].sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });

  return (
    <View style={[styles.screen, { backgroundColor: bgColor }]}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.header, { opacity: fadeAnim }]}>
          <Text style={[styles.title, { color: textColor }]}>Reminders</Text>
          <Text style={[styles.subtitle, { color: mutedText }]}>Stay on top of tasks</Text>
        </Animated.View>

        <View style={styles.quickStats}>
          <View style={[styles.statBadge, { backgroundColor: cardColor, borderColor }]}>
            <Text style={[styles.statNumber, { color: accentColor }]}>{totalReminders}</Text>
            <Text style={[styles.statLabel, { color: mutedText }]}>Total</Text>
          </View>
          <View style={[styles.statBadge, { backgroundColor: cardColor, borderColor }]}>
            <Text style={[styles.statNumber, { color: '#10B981' }]}>{completedCount}</Text>
            <Text style={[styles.statLabel, { color: mutedText }]}>Done</Text>
          </View>
          <View style={[styles.statBadge, { backgroundColor: cardColor, borderColor }]}>
            <Text style={[styles.statNumber, { color: '#F59E0B' }]}>{pendingCount}</Text>
            <Text style={[styles.statLabel, { color: mutedText }]}>Pending</Text>
          </View>
          <View style={[styles.statBadge, { backgroundColor: cardColor, borderColor }]}>
            <Text style={[styles.statNumber, { color: '#EF4444' }]}>{highPriorityCount}</Text>
            <Text style={[styles.statLabel, { color: mutedText }]}>Urgent</Text>
          </View>
        </View>

        <Pressable
          onPress={() => setShowModal(true)}
          style={[styles.addButton, { backgroundColor: accentColor }]}
        >
          <Ionicons name="add-circle" size={20} color="#FFFFFF" />
          <Text style={[styles.addButtonText, { color: '#FFFFFF' }]}>Add Reminder</Text>
        </Pressable>

        {sortedReminders.length > 0 && (
          <Text style={[styles.sectionTitle, { color: textColor }]}>
            {completedCount > 0 ? 'Your Reminders' : 'Upcoming'}
          </Text>
        )}

        <FlatList
          data={sortedReminders}
          scrollEnabled={false}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View
              style={[
                styles.reminderItem,
                { backgroundColor: cardColor, borderColor },
                item.completed && styles.completedReminder,
              ]}
            >
              <Pressable
                style={[
                  styles.checkbox,
                  {
                    borderColor: getPriorityColor(item.priority),
                    backgroundColor: item.completed ? getPriorityColor(item.priority) : 'transparent',
                  },
                ]}
                onPress={() => toggleReminder(item.id)}
              >
                {item.completed && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
              </Pressable>

              <Pressable style={styles.reminderLeft}>
                <Text style={[styles.reminderTitle, { color: textColor }]}>{item.title}</Text>
                {item.description && (
                  <Text style={[styles.reminderDescription, { color: mutedText }]}>
                    {item.description}
                  </Text>
                )}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                  <Text style={[styles.reminderTime, { color: mutedText }]}>
                    <Ionicons name="time-outline" size={12} /> {item.time}
                  </Text>
                  <Text style={[styles.reminderTime, { color: mutedText }]}>
                    {item.date}
                  </Text>
                </View>
              </Pressable>

              <View
                style={[
                  styles.priorityBadge,
                  { backgroundColor: getPriorityColor(item.priority) + '22' },
                ]}
              >
                <Text style={[styles.priorityText, { color: getPriorityColor(item.priority) }]}>
                  {item.priority.charAt(0).toUpperCase()}
                </Text>
              </View>

              <Pressable
                style={styles.deleteButton}
                onPress={() => deleteReminder(item.id)}
              >
                <Ionicons name="trash-outline" size={18} color="#EF4444" />
              </Pressable>
            </View>
          )}
          ListEmptyComponent={
            <Text style={[styles.emptyText, { color: mutedText }]}>
              No reminders yet. Add one to get started! 🎯
            </Text>
          }
        />
      </ScrollView>

      <Modal transparent visible={showModal} animationType="slide">
        <View style={[styles.modalOverlay]}>
          <View style={[styles.modalContent, { backgroundColor: cardColor }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalTitle, { color: textColor }]}>New Reminder</Text>

              <Text style={[styles.label, { color: textColor }]}>Title *</Text>
              <TextInput
                placeholder="What do you need to do?"
                placeholderTextColor={mutedText}
                value={newTitle}
                onChangeText={setNewTitle}
                style={[styles.input, { color: textColor, borderColor, backgroundColor: isDark ? '#0F1115' : '#F9FAFB' }]}
              />

              <Text style={[styles.label, { color: textColor }]}>Description</Text>
              <TextInput
                placeholder="Add details (optional)"
                placeholderTextColor={mutedText}
                value={newDescription}
                onChangeText={setNewDescription}
                style={[styles.input, { color: textColor, borderColor, backgroundColor: isDark ? '#0F1115' : '#F9FAFB' }]}
                multiline
              />

              <Text style={[styles.label, { color: textColor }]}>Time *</Text>
              <TextInput
                placeholder="e.g., 10:30 AM"
                placeholderTextColor={mutedText}
                value={newTime}
                onChangeText={setNewTime}
                style={[styles.input, { color: textColor, borderColor, backgroundColor: isDark ? '#0F1115' : '#F9FAFB' }]}
              />

              <Text style={[styles.label, { color: textColor }]}>Date</Text>
              <View style={styles.categoryGrid}>
                {['Today', 'Tomorrow', 'This Week'].map((date) => (
                  <Pressable
                    key={date}
                    onPress={() => setNewDate(date)}
                    style={[
                      styles.categoryButton,
                      {
                        borderColor: newDate === date ? accentColor : borderColor,
                        backgroundColor: newDate === date ? accentColor : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.priorityText,
                        { color: newDate === date ? '#FFFFFF' : textColor },
                      ]}
                    >
                      {date}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={[styles.label, { color: textColor }]}>Priority</Text>
              <View style={styles.priorityRow}>
                {PRIORITY_OPTIONS.map((option) => (
                  <Pressable
                    key={option.value}
                    onPress={() => setNewPriority(option.value)}
                    style={[
                      styles.priorityButton,
                      {
                        borderColor: newPriority === option.value ? option.color : borderColor,
                        backgroundColor: newPriority === option.value ? option.color : 'transparent',
                      },
                    ]}
                  >
                    <Text style={styles.statIcon}>{option.icon}</Text>
                    <Text
                      style={[
                        styles.priorityText,
                        { color: newPriority === option.value ? '#FFFFFF' : textColor },
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={[styles.label, { color: textColor }]}>Category</Text>
              <View style={styles.categoryGrid}>
                {CATEGORY_OPTIONS.map((option) => (
                  <Pressable
                    key={option.value}
                    onPress={() => setNewCategory(option.value)}
                    style={[
                      styles.categoryButton,
                      {
                        borderColor: newCategory === option.value ? option.color : borderColor,
                        backgroundColor: newCategory === option.value ? option.color : 'transparent',
                      },
                    ]}
                  >
                    <Ionicons
                      name={option.icon}
                      size={20}
                      color={newCategory === option.value ? '#FFFFFF' : option.color}
                    />
                    <Text
                      style={[
                        styles.priorityText,
                        { color: newCategory === option.value ? '#FFFFFF' : textColor },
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
                  onPress={addReminder}
                  style={[styles.actionButton, { backgroundColor: accentColor, borderColor: accentColor }]}
                >
                  <Text style={[styles.actionText, { color: '#FFFFFF' }]}>Add</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
