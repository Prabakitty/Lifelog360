import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import React, { useState } from 'react';
import {
    Dimensions,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View
} from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DAY_SIZE = (SCREEN_WIDTH - 60) / 7;
const IMAGE_PREVIEW_SIZE = (SCREEN_WIDTH - 48) / 3;

type LogEntry = {
  id: string;
  date: string;
  title: string;
  content: string;
  timestamp: number;
  images?: { uri: string }[];
  mood_emoji?: string;
  tags?: string[];
};

type CalendarDayData = {
  date: Date;
  hasLog: boolean;
  logs: LogEntry[];
  dateString: string;
};

type CalendarViewProps = {
  logs: LogEntry[];
  onLogPress: (log: LogEntry) => void;
  isDark: boolean;
  textColor: string;
  cardColor: string;
  borderColor: string;
  accentColor: string;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  monthText: {
    fontSize: 20,
    fontWeight: '700',
  },
  navButton: {
    padding: 8,
    borderRadius: 8,
  },
  weekDaysRow: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    paddingVertical: 12,
    justifyContent: 'space-around',
  },
  weekDayText: {
    width: DAY_SIZE,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.6,
  },
  calendarGrid: {
    paddingHorizontal: 15,
    paddingBottom: 12,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 8,
  },
  dayCell: {
    width: DAY_SIZE,
    height: DAY_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: DAY_SIZE / 2,
    position: 'relative',
  },
  dayNumber: {
    fontSize: 14,
    fontWeight: '600',
  },
  logIndicator: {
    position: 'absolute',
    bottom: 4,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  moodIndicator: {
    position: 'absolute',
    top: 2,
    right: 2,
    fontSize: 12,
  },
  storyArchiveView: {
    flex: 1,
  },
  storyGrid: {
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  storyMonthHeader: {
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  storyMonthText: {
    fontSize: 18,
    fontWeight: '700',
  },
  storyRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 8,
    marginBottom: 16,
  },
  storyCard: {
    width: IMAGE_PREVIEW_SIZE,
    height: IMAGE_PREVIEW_SIZE * 1.4,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
  },
  storyImage: {
    width: '100%',
    height: '100%',
  },
  storyTextCard: {
    width: '100%',
    height: '100%',
    padding: 12,
    justifyContent: 'center',
  },
  storyOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 8,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  storyDate: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFF',
    marginBottom: 2,
  },
  storyTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFF',
  },
  storyMood: {
    position: 'absolute',
    top: 8,
    right: 8,
    fontSize: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
  },
  modalContent: {
    flex: 1,
    paddingTop: 60,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  modalDate: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFF',
  },
  closeButton: {
    padding: 8,
  },
  dayLogsContainer: {
    padding: 20,
  },
  dayLogCard: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  dayLogHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  dayLogTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFF',
    flex: 1,
  },
  dayLogMood: {
    fontSize: 28,
  },
  dayLogContent: {
    fontSize: 14,
    color: '#FFF',
    lineHeight: 22,
    opacity: 0.9,
    marginBottom: 12,
  },
  dayLogImages: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  dayLogImage: {
    width: (SCREEN_WIDTH - 80) / 3,
    height: (SCREEN_WIDTH - 80) / 3,
    borderRadius: 8,
  },
  dayLogTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  dayLogTag: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  dayLogTagText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFF',
  },
  emptyDayView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyDayText: {
    fontSize: 16,
    color: '#FFF',
    opacity: 0.7,
    marginTop: 12,
    textAlign: 'center',
  },
});

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export default function CalendarArchiveView({
  logs,
  onLogPress,
  isDark,
  textColor,
  cardColor,
  borderColor,
  accentColor,
}: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'calendar' | 'archive'>('archive');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const getCalendarDays = (year: number, month: number): CalendarDayData[][] => {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startingDayOfWeek = firstDay.getDay();
    const totalDays = lastDay.getDate();

    const weeks: CalendarDayData[][] = [];
    let currentWeek: CalendarDayData[] = [];

    // Fill empty days at the start
    for (let i = 0; i < startingDayOfWeek; i++) {
      const date = new Date(year, month, 1 - (startingDayOfWeek - i));
      currentWeek.push({
        date,
        hasLog: false,
        logs: [],
        dateString: date.toISOString().split('T')[0],
      });
    }

    // Fill actual month days
    for (let day = 1; day <= totalDays; day++) {
      const date = new Date(year, month, day);
      const dateString = date.toISOString().split('T')[0];
      const dayLogs = logs.filter((log) => {
        const logDate = new Date(log.timestamp);
        return logDate.toISOString().split('T')[0] === dateString;
      });

      currentWeek.push({
        date,
        hasLog: dayLogs.length > 0,
        logs: dayLogs,
        dateString,
      });

      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    }

    // Fill remaining days
    if (currentWeek.length > 0) {
      const remaining = 7 - currentWeek.length;
      for (let i = 1; i <= remaining; i++) {
        const date = new Date(year, month + 1, i);
        currentWeek.push({
          date,
          hasLog: false,
          logs: [],
          dateString: date.toISOString().split('T')[0],
        });
      }
      weeks.push(currentWeek);
    }

    return weeks;
  };

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const handleDayPress = (dayData: CalendarDayData) => {
    if (dayData.hasLog) {
      setSelectedDate(dayData.date);
      setModalVisible(true);
    }
  };

  const getLogsGroupedByMonth = () => {
    const grouped: { [key: string]: LogEntry[] } = {};
    logs.forEach((log) => {
      const date = new Date(log.timestamp);
      const key = `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(log);
    });
    return grouped;
  };

  const renderCalendarView = () => {
    const weeks = getCalendarDays(currentDate.getFullYear(), currentDate.getMonth());
    const isCurrentMonth = (day: CalendarDayData) => {
      return day.date.getMonth() === currentDate.getMonth();
    };

    return (
      <View style={styles.container}>
        <View style={[styles.calendarHeader, { borderColor }]}>
          <Pressable style={styles.navButton} onPress={goToPreviousMonth}>
            <ChevronLeft size={24} color={textColor} />
          </Pressable>
          <Text style={[styles.monthText, { color: textColor }]}>
            {MONTHS[currentDate.getMonth()]} {currentDate.getFullYear()}
          </Text>
          <Pressable style={styles.navButton} onPress={goToNextMonth}>
            <ChevronRight size={24} color={textColor} />
          </Pressable>
        </View>

        <View style={styles.weekDaysRow}>
          {WEEK_DAYS.map((day) => (
            <Text key={day} style={[styles.weekDayText, { color: textColor }]}>
              {day}
            </Text>
          ))}
        </View>

        <ScrollView style={styles.calendarGrid}>
          {weeks.map((week, weekIndex) => (
            <View key={weekIndex} style={styles.weekRow}>
              {week.map((day, dayIndex) => {
                const isCurrent = isCurrentMonth(day);
                const isToday =
                  day.dateString === new Date().toISOString().split('T')[0];

                return (
                  <Pressable
                    key={dayIndex}
                    style={[
                      styles.dayCell,
                      {
                        backgroundColor: isToday
                          ? accentColor
                          : day.hasLog
                          ? isDark
                            ? 'rgba(59, 130, 246, 0.2)'
                            : 'rgba(37, 99, 235, 0.1)'
                          : 'transparent',
                      },
                    ]}
                    onPress={() => handleDayPress(day)}
                    disabled={!day.hasLog}
                  >
                    <Text
                      style={[
                        styles.dayNumber,
                        {
                          color: isToday
                            ? '#FFF'
                            : isCurrent
                            ? textColor
                            : isDark
                            ? '#555'
                            : '#CCC',
                        },
                      ]}
                    >
                      {day.date.getDate()}
                    </Text>
                    {day.hasLog && (
                      <View style={[styles.logIndicator, { backgroundColor: accentColor }]} />
                    )}
                    {day.logs[0]?.mood_emoji && (
                      <Text style={styles.moodIndicator}>{day.logs[0].mood_emoji}</Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderArchiveView = () => {
    const groupedLogs = getLogsGroupedByMonth();
    const monthKeys = Object.keys(groupedLogs).sort((a, b) => {
      const dateA = new Date(groupedLogs[a][0].timestamp);
      const dateB = new Date(groupedLogs[b][0].timestamp);
      return dateB.getTime() - dateA.getTime();
    });

    return (
      <ScrollView style={styles.storyArchiveView}>
        {monthKeys.map((monthKey) => (
          <View key={monthKey}>
            <View style={styles.storyMonthHeader}>
              <Text style={[styles.storyMonthText, { color: textColor }]}>{monthKey}</Text>
            </View>
            <View style={styles.storyRow}>
              {groupedLogs[monthKey].map((log) => (
                <Pressable
                  key={log.id}
                  style={[styles.storyCard, { borderColor: accentColor }]}
                  onPress={() => onLogPress(log)}
                >
                  {log.images && log.images.length > 0 ? (
                    <>
                      <ExpoImage
                        source={{ uri: log.images[0].uri }}
                        style={styles.storyImage}
                        contentFit="cover"
                      />
                      <View style={styles.storyOverlay}>
                        <Text style={styles.storyDate}>{log.date}</Text>
                        <Text style={styles.storyTitle} numberOfLines={1}>
                          {log.title}
                        </Text>
                      </View>
                    </>
                  ) : (
                    <View style={[styles.storyTextCard, { backgroundColor: cardColor }]}>
                      <Text style={styles.storyDate}>{log.date}</Text>
                      <Text
                        style={[styles.storyTitle, { color: textColor, fontSize: 13 }]}
                        numberOfLines={4}
                      >
                        {log.content}
                      </Text>
                    </View>
                  )}
                  {log.mood_emoji && <Text style={styles.storyMood}>{log.mood_emoji}</Text>}
                </Pressable>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    );
  };

  const renderDayDetailsModal = () => {
    if (!selectedDate) return null;

    const dateString = selectedDate.toISOString().split('T')[0];
    const dayLogs = logs.filter((log) => {
      const logDate = new Date(log.timestamp);
      return logDate.toISOString().split('T')[0] === dateString;
    });

    return (
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalDate}>
              {selectedDate.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </Text>
            <Pressable style={styles.closeButton} onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={28} color="#FFF" />
            </Pressable>
          </View>

          {dayLogs.length > 0 ? (
            <ScrollView style={styles.modalContent}>
              <View style={styles.dayLogsContainer}>
                {dayLogs.map((log) => (
                  <Pressable
                    key={log.id}
                    style={styles.dayLogCard}
                    onPress={() => {
                      setModalVisible(false);
                      onLogPress(log);
                    }}
                  >
                    <View style={styles.dayLogHeader}>
                      <Text style={styles.dayLogTitle}>{log.title}</Text>
                      {log.mood_emoji && <Text style={styles.dayLogMood}>{log.mood_emoji}</Text>}
                    </View>

                    <Text style={styles.dayLogContent}>{log.content}</Text>

                    {log.images && log.images.length > 0 && (
                      <View style={styles.dayLogImages}>
                        {log.images.map((img, idx) => (
                          <ExpoImage
                            key={idx}
                            source={{ uri: img.uri }}
                            style={styles.dayLogImage}
                            contentFit="cover"
                          />
                        ))}
                      </View>
                    )}

                    {log.tags && log.tags.length > 0 && (
                      <View style={styles.dayLogTags}>
                        {log.tags.map((tag, idx) => (
                          <View key={idx} style={styles.dayLogTag}>
                            <Text style={styles.dayLogTagText}>{tag}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          ) : (
            <View style={styles.emptyDayView}>
              <Ionicons name="calendar-outline" size={64} color="#FFF" style={{ opacity: 0.3 }} />
              <Text style={styles.emptyDayText}>No logs for this day</Text>
            </View>
          )}
        </View>
      </Modal>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#0E0F12' : '#F6F7FB' }]}>
      {/* Toggle View Mode */}
      <View style={[styles.calendarHeader, { borderColor }]}>
        <Pressable
          style={[
            styles.navButton,
            { backgroundColor: viewMode === 'calendar' ? accentColor : 'transparent' },
          ]}
          onPress={() => setViewMode('calendar')}
        >
          <Ionicons
            name="calendar"
            size={20}
            color={viewMode === 'calendar' ? '#FFF' : textColor}
          />
        </Pressable>
        <Text style={[styles.monthText, { color: textColor }]}>
          {viewMode === 'calendar' ? 'Calendar' : 'Archive'}
        </Text>
        <Pressable
          style={[
            styles.navButton,
            { backgroundColor: viewMode === 'archive' ? accentColor : 'transparent' },
          ]}
          onPress={() => setViewMode('archive')}
        >
          <Ionicons name="grid" size={20} color={viewMode === 'archive' ? '#FFF' : textColor} />
        </Pressable>
      </View>

      {viewMode === 'calendar' ? renderCalendarView() : renderArchiveView()}

      {renderDayDetailsModal()}
    </View>
  );
}
