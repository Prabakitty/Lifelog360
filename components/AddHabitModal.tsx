import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
    Alert,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TimePickerAndroid,
    View,
} from 'react-native';

import type { HabitCreateInput } from '@/hooks/useHabits';
import type { FrequencyType } from '@/lib/frequencyEngine';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSave: (input: HabitCreateInput) => Promise<void>;
  isDark?: boolean;
};

const colors = ['#22C55E', '#F59E0B', '#7DEAFF', '#A78BFA', '#F43F5E', '#06B6D4'];
const icons = ['barbell', 'book', 'school', 'leaf', 'water', 'walk', 'fitness', 'checkmark-circle'];
const categories = ['Gym', 'Study', 'Health', 'Mind', 'Work'];
const weekDays = [
  { label: 'Mon', value: 1 },
  { label: 'Tue', value: 2 },
  { label: 'Wed', value: 3 },
  { label: 'Thu', value: 4 },
  { label: 'Fri', value: 5 },
  { label: 'Sat', value: 6 },
  { label: 'Sun', value: 7 },
];

function normalizeReminderTime(value: string): string | null {
  const cleaned = value.trim().replace('.', ':');
  const match = cleaned.match(/^(\d{1,2}):(\d{1,2})$/);
  if (!match) {
    return null;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (Number.isNaN(hours) || Number.isNaN(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function formatHourTo24(hour: number, period: 'AM' | 'PM'): number {
  if (period === 'AM') {
    return hour === 12 ? 0 : hour;
  }
  return hour === 12 ? 12 : hour + 12;
}

function formatHourTo12(hour: number): { hour: number; period: 'AM' | 'PM' } {
  if (hour === 0) return { hour: 12, period: 'AM' };
  if (hour < 12) return { hour, period: 'AM' };
  if (hour === 12) return { hour: 12, period: 'PM' };
  return { hour: hour - 12, period: 'PM' };
}

const openTimePicker = async (currentHour: number, currentMinute: number, onSelect: (h: number, m: number) => void) => {
  try {
    const result = await TimePickerAndroid.open({
      hour: currentHour,
      minute: currentMinute,
      is24Hour: false,
    });

    if (result.action === TimePickerAndroid.timeSetAction) {
      onSelect(result.hour, result.minute);
    }
  } catch ({ code }) {
    console.log(`Error in timepicker ${code}.`);
  }
};

export function AddHabitModal({ visible, onClose, onSave, isDark = false }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(colors[0]);
  const [icon, setIcon] = useState(icons[0]);
  const [category, setCategory] = useState(categories[0]);
  const [customCategory, setCustomCategory] = useState('');
  const [frequencyType, setFrequencyType] = useState<FrequencyType>('everyday');
  const [selectedWeekdays, setSelectedWeekdays] = useState<number[]>([1, 3, 5]);
  const [monthDaysText, setMonthDaysText] = useState('1,15,30');
  const [daysPerPeriod, setDaysPerPeriod] = useState('3');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('20:00');
  const [reminderHour, setReminderHour] = useState(20);
  const [reminderMinute, setReminderMinute] = useState(0);
  const [reminderPeriod, setReminderPeriod] = useState<'AM' | 'PM'>('PM');
  const [showStreaks, setShowStreaks] = useState(true);
  const [saving, setSaving] = useState(false);

  const parsedMonthDays = useMemo(
    () =>
      monthDaysText
        .split(',')
        .map((item) => Number(item.trim()))
        .filter((item) => item >= 1 && item <= 31),
    [monthDaysText]
  );

  const toggleWeekday = (day: number) => {
    setSelectedWeekdays((prev) => (prev.includes(day) ? prev.filter((item) => item !== day) : [...prev, day]));
  };

  const buildPayload = (): HabitCreateInput => {
    if (frequencyType === 'specific_weekdays') {
      return {
        title,
        description,
        color,
        icon,
        category: customCategory.trim() || category,
        frequency_type: frequencyType,
        frequency_data: { weekdays: selectedWeekdays.length ? selectedWeekdays : [1] },
        reminder_time: reminderEnabled ? `${String(formatHourTo24(reminderHour, reminderPeriod)).padStart(2, '0')}:${String(reminderMinute).padStart(2, '0')}` : null,
        show_streaks: showStreaks,
      };
    }

    if (frequencyType === 'specific_month_days') {
      return {
        title,
        description,
        color,
        icon,
        category: customCategory.trim() || category,
        frequency_type: frequencyType,
        frequency_data: { monthDays: parsedMonthDays.length ? parsedMonthDays : [1] },
        reminder_time: reminderEnabled ? `${String(formatHourTo24(reminderHour, reminderPeriod)).padStart(2, '0')}:${String(reminderMinute).padStart(2, '0')}` : null,
        show_streaks: showStreaks,
      };
    }

    if (frequencyType === 'some_days_per_period') {
      return {
        title,
        description,
        color,
        icon,
        category: customCategory.trim() || category,
        frequency_type: frequencyType,
        frequency_data: {
          daysPerPeriod: Math.max(1, Number(daysPerPeriod || '1')),
          period: 'week',
        },
        reminder_time: reminderEnabled ? `${String(formatHourTo24(reminderHour, reminderPeriod)).padStart(2, '0')}:${String(reminderMinute).padStart(2, '0')}` : null,
        show_streaks: showStreaks,
      };
    }

    return {
      title,
      description,
      color,
      icon,
      category: customCategory.trim() || category,
      frequency_type: 'everyday',
      frequency_data: {},
      reminder_time: reminderEnabled ? `${String(formatHourTo24(reminderHour, reminderPeriod)).padStart(2, '0')}:${String(reminderMinute).padStart(2, '0')}` : null,
      show_streaks: showStreaks,
    };
  };

  const handleSave = async () => {
    if (!title.trim()) return;

    const normalizedReminderTime = reminderEnabled ? normalizeReminderTime(reminderTime) : null;
    if (reminderEnabled && !normalizedReminderTime) {
      Alert.alert('Invalid time', 'Reminder time must be HH:mm. Example: 21:30');
      return;
    }

    if (normalizedReminderTime && normalizedReminderTime !== reminderTime) {
      setReminderTime(normalizedReminderTime);
    }

    setSaving(true);
    try {
      const finalReminderTime = reminderEnabled
        ? `${String(formatHourTo24(reminderHour, reminderPeriod)).padStart(2, '0')}:${String(reminderMinute).padStart(2, '0')}`
        : null;

      await onSave({
        ...buildPayload(),
        reminder_time: finalReminderTime,
      });
      setTitle('');
      setDescription('');
      setCustomCategory('');
      setFrequencyType('everyday');
      setReminderEnabled(false);
      setReminderTime('20:00');
      setReminderHour(20);
      setReminderMinute(0);
      setReminderPeriod('PM');
      onClose();
    } catch (error) {
      Alert.alert('Habit not saved', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.overlay, isDark ? styles.overlayDark : styles.overlayLight]}>
        <View style={[styles.sheet, isDark ? styles.sheetDark : styles.sheetLight]}>
          <Text style={[styles.heading, isDark ? styles.headingDark : styles.headingLight]}>Add Habit</Text>
          <ScrollView contentContainerStyle={styles.content}>
            <TextInput value={title} onChangeText={setTitle} placeholder="Title" placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'} style={[styles.input, isDark ? styles.inputDark : styles.inputLight]} />
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Description"
              placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
              style={[styles.input, isDark ? styles.inputDark : styles.inputLight, styles.textArea]}
              multiline
            />

            <Text style={[styles.label, isDark ? styles.labelDark : styles.labelLight]}>Color</Text>
            <View style={styles.rowWrap}>
              {colors.map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setColor(item)}
                  style={[styles.colorDot, { backgroundColor: item }, color === item && styles.colorDotActive]}
                />
              ))}
            </View>

            <Text style={[styles.label, isDark ? styles.labelDark : styles.labelLight]}>Icon</Text>
            <View style={styles.rowWrap}>
              {icons.map((item) => (
                <Pressable key={item} onPress={() => setIcon(item)} style={[styles.iconCell, icon === item && styles.activeCell]}>
                  <Ionicons name={item as never} size={18} color={icon === item ? '#7DEAFF' : '#9CA3AF'} />
                </Pressable>
              ))}
            </View>

            <Text style={[styles.label, isDark ? styles.labelDark : styles.labelLight]}>Category</Text>
            <View style={styles.rowWrap}>
              {categories.map((item) => (
                <Pressable key={item} onPress={() => setCategory(item)} style={[styles.chip, category === item && styles.chipActive]}>
                  <Text style={[styles.chipText, category === item && styles.chipTextActive]}>{item}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={customCategory}
              onChangeText={setCustomCategory}
              placeholder="Custom category"
              placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
              style={[styles.input, isDark ? styles.inputDark : styles.inputLight]}
            />

            <Text style={[styles.label, isDark ? styles.labelDark : styles.labelLight]}>Frequency</Text>
            <View style={styles.rowWrap}>
              {[
                { key: 'everyday', label: 'Everyday' },
                { key: 'specific_weekdays', label: 'Weekdays' },
                { key: 'specific_month_days', label: 'Month days' },
                { key: 'some_days_per_period', label: 'X / week' },
              ].map((item) => (
                <Pressable
                  key={item.key}
                  onPress={() => setFrequencyType(item.key as FrequencyType)}
                  style={[styles.chip, frequencyType === item.key && styles.chipActive]}
                >
                  <Text style={[styles.chipText, frequencyType === item.key && styles.chipTextActive]}>{item.label}</Text>
                </Pressable>
              ))}
            </View>

            {frequencyType === 'specific_weekdays' && (
              <View style={styles.rowWrap}>
                {weekDays.map((day) => (
                  <Pressable
                    key={day.value}
                    onPress={() => toggleWeekday(day.value)}
                    style={[styles.chip, selectedWeekdays.includes(day.value) && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, selectedWeekdays.includes(day.value) && styles.chipTextActive]}>{day.label}</Text>
                  </Pressable>
                ))}
              </View>
            )}

            {frequencyType === 'specific_month_days' && (
              <TextInput
                value={monthDaysText}
                onChangeText={setMonthDaysText}
                placeholder="1,15,30"
                placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                style={[styles.input, isDark ? styles.inputDark : styles.inputLight]}
              />
            )}

            {frequencyType === 'some_days_per_period' && (
              <TextInput
                value={daysPerPeriod}
                onChangeText={setDaysPerPeriod}
                placeholder="3"
                placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                keyboardType="number-pad"
                style={[styles.input, isDark ? styles.inputDark : styles.inputLight]}
              />
            )}

            <View style={styles.switchRow}>
              <Text style={[styles.label, isDark ? styles.labelDark : styles.labelLight]}>Reminder</Text>
              <Switch value={reminderEnabled} onValueChange={setReminderEnabled} />
            </View>

            {reminderEnabled && (
              <Pressable
                onPress={() =>
                  void openTimePicker(reminderHour, reminderMinute, (h, m) => {
                    setReminderHour(h);
                    setReminderMinute(m);
                    const pd = h >= 12 ? 'PM' : 'AM';
                    setReminderPeriod(pd);
                  })
                }
                style={styles.timePickerButton}
              >
                <Ionicons name="time" size={16} color="#7DEAFF" />
                <Text style={styles.timePickerText}>
                  {String(reminderHour).padStart(2, '0')}:{String(reminderMinute).padStart(2, '0')} {reminderPeriod}
                </Text>
              </Pressable>
            )}

            <View style={styles.switchRow}>
              <Text style={[styles.label, isDark ? styles.labelDark : styles.labelLight]}>Show streaks</Text>
              <Switch value={showStreaks} onValueChange={setShowStreaks} />
            </View>
          </ScrollView>

          <View style={[styles.footer, isDark ? styles.footerDark : styles.footerLight]}>
            <Pressable onPress={onClose} style={[styles.secondaryButton, isDark ? styles.secondaryButtonDark : styles.secondaryButtonLight]}>
              <Text style={[styles.secondaryText, isDark ? styles.secondaryTextDark : styles.secondaryTextLight]}>Cancel</Text>
            </Pressable>
            <Pressable onPress={handleSave} disabled={saving} style={styles.primaryButton}>
              <Text style={styles.primaryText}>{saving ? 'Saving...' : 'Save Habit'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: '#00000099',
    justifyContent: 'flex-end',
  },
  overlayDark: {
    backgroundColor: '#00000099',
  },
  overlayLight: {
    backgroundColor: '#00000080',
  },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
  },
  sheetDark: {
    backgroundColor: '#0E1422',
    borderColor: '#1F2937',
  },
  sheetLight: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
  },
  heading: {
    fontSize: 20,
    fontWeight: '800',
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  headingDark: {
    color: '#F9FAFB',
  },
  headingLight: {
    color: '#0F172A',
  },
  content: {
    padding: 16,
    gap: 10,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputDark: {
    borderColor: '#263248',
    backgroundColor: '#111B2E',
    color: '#F9FAFB',
  },
  inputLight: {
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
    color: '#0F172A',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  label: {
    fontWeight: '700',
  },
  labelDark: {
    color: '#E5E7EB',
  },
  labelLight: {
    color: '#1F2937',
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  colorDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  colorDotActive: {
    borderWidth: 2,
    borderColor: '#F9FAFB',
  },
  iconCell: {
    width: 38,
    height: 38,
    borderWidth: 1,
    borderColor: '#2B364B',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeCell: {
    borderColor: '#7DEAFF',
    backgroundColor: '#0C1728',
  },
  chip: {
    borderWidth: 1,
    borderColor: '#2B364B',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipActive: {
    borderColor: '#22C55E',
    backgroundColor: '#22C55E22',
  },
  chipText: {
    color: '#9CA3AF',
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#86EFAC',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  footerDark: {
    borderColor: '#1F2937',
  },
  footerLight: {
    borderColor: '#E5E7EB',
  },
  secondaryButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
  },
  secondaryButtonDark: {
    borderColor: '#2B364B',
  },
  secondaryButtonLight: {
    borderColor: '#D1D5DB',
  },
  secondaryText: {
    fontWeight: '700',
  },
  secondaryTextDark: {
    color: '#9CA3AF',
  },
  secondaryTextLight: {
    color: '#4B5563',
  },
  primaryButton: {
    flex: 1,
    backgroundColor: '#22C55E',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
  },
  primaryText: {
    color: '#052E16',
    fontWeight: '800',
  },
});
