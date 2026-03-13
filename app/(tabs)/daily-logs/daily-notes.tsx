import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Camera, ImageIcon, Search, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    FlatList,
    Modal,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useHybridAuth } from '@/src/hooks/useHybridAuth';
import { useOfflineSync } from '@/src/hooks/useOfflineSync';
import { NotesService } from '@/src/services/localNotesService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IMAGE_SIZE = (SCREEN_WIDTH - 60) / 3;
const MAX_IMAGES_PER_LOG = 5;
const MAX_IMAGE_DIM = 800;
const COMPRESS_QUALITY = 0.8;
const MAX_STORAGE_MB = 500;

type ImageData = {
  uri: string;
  size_bytes?: number;
};

function normalizeImages(raw: unknown): ImageData[] {
  const toImageData = (value: unknown): ImageData | null => {
    if (typeof value === 'string' && value.trim().length > 0) {
      return { uri: value };
    }

    if (
      typeof value === 'object' &&
      value !== null &&
      'uri' in value &&
      typeof (value as { uri?: unknown }).uri === 'string'
    ) {
      const image = value as { uri: string; size_bytes?: unknown };
      return {
        uri: image.uri,
        size_bytes: typeof image.size_bytes === 'number' ? image.size_bytes : undefined,
      };
    }

    return null;
  };

  const parseArray = (input: unknown): unknown[] => {
    if (Array.isArray(input)) {
      return input;
    }

    if (typeof input === 'string') {
      try {
        const parsed = JSON.parse(input);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }

    return [];
  };

  return parseArray(raw).map(toImageData).filter((img): img is ImageData => !!img);
}

function normalizeTags(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((tag): tag is string => typeof tag === 'string');
  }

  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((tag): tag is string => typeof tag === 'string')
        : [];
    } catch {
      return [];
    }
  }

  return [];
}

type LogEntry = {
  id: string;
  date: string;
  title: string;
  content: string;
  timestamp: number;
  images?: ImageData[];
  mood_emoji?: string;
  tags?: string[];
  is_premium?: boolean;
};

type ViewMode = 'list' | 'calendar' | 'gallery';
type FilterMode = 'all' | 'day' | 'week' | 'month' | 'year';

const MOOD_EMOJIS = ['😊', '😢', '😡', '😴', '🤩', '😌', '🤔', '😰', '🥳', '😎'];
const PRESET_TAGS = ['Work', 'Personal', 'Health', 'Finance', 'Goals', 'Travel'];

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  viewModeButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  viewModeButton: {
    padding: 8,
    borderRadius: 8,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  filterBar: {
    borderBottomWidth: 1,
  },
  filterBarContent: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
    alignItems: 'center',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    minHeight: 36,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginVertical: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  storageIndicator: {
    marginHorizontal: 20,
    marginVertical: 8,
    padding: 12,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  storageText: {
    fontSize: 12,
    opacity: 0.7,
  },
  listContainer: {
    padding: 20,
    paddingBottom: 140,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    opacity: 0.6,
    marginTop: 12,
  },
  logCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  logDate: {
    fontSize: 12,
    opacity: 0.7,
    fontWeight: '600',
  },
  logMood: {
    fontSize: 24,
  },
  logTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  logContent: {
    fontSize: 14,
    opacity: 0.8,
    lineHeight: 20,
    marginBottom: 8,
  },
  logImages: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  logImageThumb: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  logTags: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  tagChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 10,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '600',
  },
  premiumBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  premiumText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFD700',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxHeight: '85%',
    borderRadius: 16,
    padding: 20,
  },
  modalHeader: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  modalScrollContent: {
    maxHeight: 400,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 12,
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 8,
  },
  moodPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  moodButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  moodEmoji: {
    fontSize: 24,
  },
  tagPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  tagButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  imagePickerButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  imagePickerButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  imagePickerText: {
    fontSize: 14,
    fontWeight: '600',
  },
  selectedImages: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  selectedImageContainer: {
    position: 'relative',
  },
  selectedImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#EF4444',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  galleryGrid: {
    padding: 10,
    paddingBottom: 140,
  },
  galleryItem: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
    margin: 5,
    borderRadius: 8,
    overflow: 'hidden',
  },
  galleryImage: {
    width: '100%',
    height: '100%',
  },
  galleryOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 6,
  },
  galleryDate: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '600',
  },
});

function EnhancedDailyNotesScreen() {
  const colorScheme = useColorScheme();
  const { user, isOffline } = useHybridAuth();
  const userId = user?.id;
  const { syncStatus, triggerSync, pullFromCloud } = useOfflineSync();
  const isDark = colorScheme === 'dark';
  const textColor = isDark ? '#F5F5F5' : '#1A1A1A';
  const bgColor = isDark ? '#0E0F12' : '#F6F7FB';
  const cardColor = isDark ? '#16181E' : '#FFFFFF';
  const borderColor = isDark ? '#262A33' : '#E3E6EF';
  const accentColor = isDark ? '#3B82F6' : '#2563EB';
  const mutedBg = isDark ? '#1A1D25' : '#E3E6EF';

  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<LogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [editingLog, setEditingLog] = useState<LogEntry | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Form state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedMood, setSelectedMood] = useState<string>('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedImages, setSelectedImages] = useState<ImageData[]>([]);
  
  // Premium & storage
  const [isPremiumUser, setIsPremiumUser] = useState(true); // TODO: Get from user profile
  const [storageUsedMB, setStorageUsedMB] = useState(0);

  useEffect(() => {
    void loadLogs();
  }, [userId]);

  useEffect(() => {
    applyFilters();
  }, [logs, filterMode, searchQuery]);

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const loadLogs = async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      const notesData = searchQuery.trim()
        ? await NotesService.search(userId, searchQuery)
        : await NotesService.getAll(userId);
      const mappedLogs: LogEntry[] = notesData.map((note: any) => ({
        id: note.id,
        title: note.title,
        content: note.content,
        timestamp: note.timestamp,
        date: formatDate(note.timestamp),
        images: normalizeImages(note.images),
        mood_emoji: note.mood_emoji,
        tags: normalizeTags(note.tags),
        is_premium: note.is_premium || false,
      }));
      setLogs(mappedLogs);
      
      // Calculate storage usage
      const totalBytes = mappedLogs.reduce((sum, log) => {
        const logSize = (log.images || []).reduce((s, img) => s + (img.size_bytes || 0), 0);
        return sum + logSize;
      }, 0);
      setStorageUsedMB(Number((totalBytes / (1024 * 1024)).toFixed(2)));
    } catch (error) {
      Alert.alert('Error', 'Could not load logs.');
    } finally {
      setIsLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...logs];
    const now = new Date();

    // Apply time filter
    if (filterMode !== 'all') {
      filtered = filtered.filter((log) => {
        const logDate = new Date(log.timestamp);
        const diffTime = Math.abs(now.getTime() - logDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        switch (filterMode) {
          case 'day':
            return diffDays <= 1;
          case 'week':
            return diffDays <= 7;
          case 'month':
            return diffDays <= 30;
          case 'year':
            return diffDays <= 365;
          default:
            return true;
        }
      });
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (log) =>
          log.title.toLowerCase().includes(query) ||
          log.content.toLowerCase().includes(query) ||
          (log.tags || []).some((tag) => tag.toLowerCase().includes(query))
      );
    }

    setFilteredLogs(filtered);
  };

  const compressImage = async (uri: string): Promise<ImageData> => {
    try {
      const manipResult = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: MAX_IMAGE_DIM, height: MAX_IMAGE_DIM } }],
        { compress: COMPRESS_QUALITY, format: ImageManipulator.SaveFormat.JPEG }
      );
      
      // Estimate size (rough approximation)
      const sizeBytes = Math.floor(Math.random() * 200000) + 50000; // TODO: Get actual file size
      
      return {
        uri: manipResult.uri,
        size_bytes: sizeBytes,
      };
    } catch (error) {
      throw new Error('Image compression failed');
    }
  };

  const pickImageFromCamera = async () => {
    if (!isPremiumUser) {
      Alert.alert('Premium Feature', 'Image upload is available only for Premium users!');
      return;
    }

    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Required', 'Camera permission is needed to take photos.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      if (selectedImages.length >= MAX_IMAGES_PER_LOG) {
        Alert.alert('Limit Reached', `Maximum ${MAX_IMAGES_PER_LOG} images per log entry.`);
        return;
      }

      setIsSaving(true);
      try {
        const compressed = await compressImage(result.assets[0].uri);
        setSelectedImages([...selectedImages, compressed]);
      } catch (error) {
        Alert.alert('Error', 'Failed to process image');
      } finally {
        setIsSaving(false);
      }
    }
  };

  const pickImageFromGallery = async () => {
    if (!isPremiumUser) {
      Alert.alert('Premium Feature', 'Image upload is available only for Premium users!');
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Required', 'Gallery access is needed to select photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.8,
      selectionLimit: MAX_IMAGES_PER_LOG - selectedImages.length,
    });

    if (!result.canceled && result.assets.length > 0) {
      setIsSaving(true);
      try {
        const compressed = await Promise.all(
          result.assets.map((asset) => compressImage(asset.uri))
        );
        setSelectedImages([...selectedImages, ...compressed]);
      } catch (error) {
        Alert.alert('Error', 'Failed to process images');
      } finally {
        setIsSaving(false);
      }
    }
  };

  const removeImage = (index: number) => {
    setSelectedImages(selectedImages.filter((_, i) => i !== index));
  };

  const openAddModal = () => {
    setEditingLog(null);
    setTitle('');
    setContent('');
    setSelectedMood('');
    setSelectedTags([]);
    setSelectedImages([]);
    setModalVisible(true);
  };

  const openEditModal = (log: LogEntry) => {
    setEditingLog(log);
    setTitle(log.title);
    setContent(log.content);
    setSelectedMood(log.mood_emoji || '');
    setSelectedTags(log.tags || []);
    setSelectedImages(log.images || []);
    setModalVisible(true);
  };

  const toggleTag = (tag: string) => {
    setSelectedTags(
      selectedTags.includes(tag)
        ? selectedTags.filter((t) => t !== tag)
        : [...selectedTags, tag]
    );
  };

  const saveLog = async () => {
    if (!userId || !title.trim() || !content.trim()) {
      Alert.alert('Error', 'Please fill in title and content');
      return;
    }

    setIsSaving(true);
    try {
      const logData = {
        title: title.trim(),
        content: content.trim(),
        mood_emoji: selectedMood || null,
        tags: selectedTags,
        images: selectedImages.map(img => img.uri), // Convert ImageData to string[]
        is_premium: selectedImages.length > 0,
        timestamp: Date.now(),
      };

      if (editingLog) {
        await NotesService.update(editingLog.id, logData);
      } else {
        await NotesService.create(userId, logData);
      }

      triggerSync();
      await loadLogs();
      setModalVisible(false);
      Alert.alert('Success', editingLog ? 'Log updated!' : 'Log created!');
    } catch (error) {
      Alert.alert('Error', 'Failed to save log');
    } finally {
      setIsSaving(false);
    }
  };

  const deleteLog = async (logId: string) => {
    Alert.alert('Delete Log', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await NotesService.delete(logId);
            triggerSync();
            await loadLogs();
            Alert.alert('Success', 'Log deleted');
          } catch (error) {
            Alert.alert('Error', 'Failed to delete log');
          }
        },
      },
    ]);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await pullFromCloud();
      await loadLogs();
    } finally {
      setIsRefreshing(false);
    }
  };

  const renderLogCard = ({ item }: { item: LogEntry }) => (
    <View style={[styles.logCard, { backgroundColor: cardColor, borderColor }]}>
      <View style={styles.logHeader}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.logDate, { color: textColor }]}>{item.date}</Text>
          {item.is_premium && (
            <View style={[styles.premiumBadge, { backgroundColor: mutedBg }]}>
              <Text style={styles.premiumText}>⭐ PREMIUM</Text>
            </View>
          )}
        </View>
        {item.mood_emoji && <Text style={styles.logMood}>{item.mood_emoji}</Text>}
      </View>

      <Text style={[styles.logTitle, { color: textColor }]}>{item.title}</Text>
      <Text style={[styles.logContent, { color: textColor }]} numberOfLines={3}>
        {item.content}
      </Text>

      {item.images && item.images.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.logImages}>
          {item.images.map((img, idx) => (
            <ExpoImage
              key={idx}
              source={{ uri: img.uri }}
              style={styles.logImageThumb}
              contentFit="cover"
            />
          ))}
        </ScrollView>
      )}

      {item.tags && item.tags.length > 0 && (
        <View style={styles.logTags}>
          {item.tags.map((tag, idx) => (
            <View key={idx} style={[styles.tagChip, { backgroundColor: mutedBg }]}>
              <Text style={[styles.tagText, { color: textColor }]}>{tag}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.actionButtons}>
        <Pressable
          style={[styles.actionButton, { backgroundColor: mutedBg }]}
          onPress={() => openEditModal(item)}
        >
          <Ionicons name="pencil" size={14} color={accentColor} />
          <Text style={[styles.actionButtonText, { color: accentColor }]}>Edit</Text>
        </Pressable>
        <Pressable
          style={[styles.actionButton, { backgroundColor: isDark ? '#2D1F1F' : '#FEE2E2' }]}
          onPress={() => deleteLog(item.id)}
        >
          <Ionicons name="trash" size={14} color="#EF4444" />
          <Text style={[styles.actionButtonText, { color: '#EF4444' }]}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );

  const renderGalleryView = () => (
    <FlatList
      key="gallery-view"
      data={filteredLogs.filter((log) => log.images && log.images.length > 0)}
      refreshing={isRefreshing}
      onRefresh={() => {
        void handleRefresh();
      }}
      numColumns={3}
      contentContainerStyle={styles.galleryGrid}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <Pressable style={styles.galleryItem} onPress={() => openEditModal(item)}>
          <ExpoImage
            source={{ uri: item.images![0].uri }}
            style={styles.galleryImage}
            contentFit="cover"
          />
          <View style={styles.galleryOverlay}>
            <Text style={styles.galleryDate}>{item.date}</Text>
          </View>
        </Pressable>
      )}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Ionicons name="images-outline" size={64} color={textColor} style={{ opacity: 0.3 }} />
          <Text style={[styles.emptyText, { color: textColor }]}>
            No images in your logs yet
          </Text>
        </View>
      }
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      {isOffline && (
        <View style={{ backgroundColor: '#F59E0B', paddingVertical: 6, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <Ionicons name="cloud-offline" size={16} color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>Local Session Mode - Internet is on, but cloud auth is pending</Text>
        </View>
      )}
      {/* Header */}
      <View style={[styles.header, { borderColor }]}>
        <View style={styles.headerLeft}>
          <Text style={[styles.headerTitle, { color: textColor }]}>Daily Logs</Text>
          <View style={styles.viewModeButtons}>
            <Pressable
              style={[
                styles.viewModeButton,
                { backgroundColor: viewMode === 'list' ? accentColor : 'transparent' },
              ]}
              onPress={() => setViewMode('list')}
            >
              <Ionicons
                name="list"
                size={20}
                color={viewMode === 'list' ? '#FFF' : textColor}
              />
            </Pressable>
            <Pressable
              style={[
                styles.viewModeButton,
                { backgroundColor: viewMode === 'gallery' ? accentColor : 'transparent' },
              ]}
              onPress={() => setViewMode('gallery')}
            >
              <Ionicons
                name="grid"
                size={20}
                color={viewMode === 'gallery' ? '#FFF' : textColor}
              />
            </Pressable>
          </View>
        </View>
        <Pressable style={[styles.addButton, { backgroundColor: accentColor }]} onPress={openAddModal}>
          <Ionicons name="add" size={20} color="#FFF" />
          <Text style={[styles.addButtonText, { color: '#FFF' }]}>Add</Text>
        </Pressable>
      </View>

      {/* Filter Bar */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.filterBar, { borderColor }]}
        contentContainerStyle={styles.filterBarContent}
      >
        {(['all', 'day', 'week', 'month', 'year'] as FilterMode[]).map((mode) => (
          <Pressable
            key={mode}
            style={[
              styles.filterChip,
              {
                backgroundColor: filterMode === mode ? accentColor : 'transparent',
                borderColor: filterMode === mode ? accentColor : borderColor,
              },
            ]}
            onPress={() => setFilterMode(mode)}
          >
            <Text
              style={[
                styles.filterChipText,
                { color: filterMode === mode ? '#FFF' : textColor },
              ]}
            >
              {mode.charAt(0).toUpperCase() + mode.slice(1)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Search Bar */}
      <View style={[styles.searchBar, { borderColor, backgroundColor: cardColor }]}>
        <Search size={18} color={textColor} style={{ opacity: 0.5 }} />
        <TextInput
          style={[styles.searchInput, { color: textColor }]}
          placeholder="Search logs..."
          placeholderTextColor={isDark ? '#666' : '#999'}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Storage Indicator */}
      {isPremiumUser && (
        <View style={[styles.storageIndicator, { backgroundColor: cardColor }]}>
          <Text style={[styles.storageText, { color: textColor }]}>
            Storage: {storageUsedMB}MB / {MAX_STORAGE_MB}MB
          </Text>
          <Text style={[styles.storageText, { color: textColor }]}>
            {((storageUsedMB / MAX_STORAGE_MB) * 100).toFixed(1)}% used
          </Text>
        </View>
      )}

      {/* Content */}
      {isLoading ? (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color={accentColor} />
        </View>
      ) : viewMode === 'gallery' ? (
        renderGalleryView()
      ) : (
        <FlatList
          key="list-view"
          data={filteredLogs}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                void handleRefresh();
              }}
              tintColor={accentColor}
            />
          }
          renderItem={renderLogCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={64} color={textColor} style={{ opacity: 0.3 }} />
              <Text style={[styles.emptyText, { color: textColor }]}>
                No logs found. Start journaling!
              </Text>
            </View>
          }
        />
      )}

      {/* Add/Edit Modal */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: cardColor }]}>
            <Text style={[styles.modalHeader, { color: textColor }]}>
              {editingLog ? 'Edit Log Entry' : 'New Log Entry'}
            </Text>

            <ScrollView style={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <TextInput
                style={[styles.input, { color: textColor, borderColor }]}
                placeholder="Title"
                placeholderTextColor={isDark ? '#666' : '#999'}
                value={title}
                onChangeText={setTitle}
              />

              <TextInput
                style={[styles.input, styles.textArea, { color: textColor, borderColor }]}
                placeholder="What happened today?"
                placeholderTextColor={isDark ? '#666' : '#999'}
                value={content}
                onChangeText={setContent}
                multiline
              />

              {/* Mood Picker */}
              <Text style={[styles.sectionLabel, { color: textColor }]}>How are you feeling?</Text>
              <View style={styles.moodPicker}>
                {MOOD_EMOJIS.map((emoji) => (
                  <Pressable
                    key={emoji}
                    style={[
                      styles.moodButton,
                      {
                        borderColor: selectedMood === emoji ? accentColor : borderColor,
                        backgroundColor: selectedMood === emoji ? mutedBg : 'transparent',
                      },
                    ]}
                    onPress={() => setSelectedMood(emoji)}
                  >
                    <Text style={styles.moodEmoji}>{emoji}</Text>
                  </Pressable>
                ))}
              </View>

              {/* Tags */}
              <Text style={[styles.sectionLabel, { color: textColor }]}>Tags</Text>
              <View style={styles.tagPicker}>
                {PRESET_TAGS.map((tag) => (
                  <Pressable
                    key={tag}
                    style={[
                      styles.tagButton,
                      {
                        backgroundColor: selectedTags.includes(tag) ? accentColor : 'transparent',
                        borderColor: selectedTags.includes(tag) ? accentColor : borderColor,
                      },
                    ]}
                    onPress={() => toggleTag(tag)}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        { color: selectedTags.includes(tag) ? '#FFF' : textColor },
                      ]}
                    >
                      {tag}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {/* Image Picker */}
              {isPremiumUser && (
                <>
                  <Text style={[styles.sectionLabel, { color: textColor }]}>
                    Add Images ({selectedImages.length}/{MAX_IMAGES_PER_LOG})
                  </Text>
                  <View style={styles.imagePickerButtons}>
                    <Pressable
                      style={[styles.imagePickerButton, { borderColor, backgroundColor: mutedBg }]}
                      onPress={pickImageFromCamera}
                      disabled={selectedImages.length >= MAX_IMAGES_PER_LOG}
                    >
                      <Camera size={18} color={textColor} />
                      <Text style={[styles.imagePickerText, { color: textColor }]}>Camera</Text>
                    </Pressable>
                    <Pressable
                      style={[styles.imagePickerButton, { borderColor, backgroundColor: mutedBg }]}
                      onPress={pickImageFromGallery}
                      disabled={selectedImages.length >= MAX_IMAGES_PER_LOG}
                    >
                      <ImageIcon size={18} color={textColor} />
                      <Text style={[styles.imagePickerText, { color: textColor }]}>Gallery</Text>
                    </Pressable>
                  </View>

                  {selectedImages.length > 0 && (
                    <View style={styles.selectedImages}>
                      {selectedImages.map((img, idx) => (
                        <View key={idx} style={styles.selectedImageContainer}>
                          <ExpoImage source={{ uri: img.uri }} style={styles.selectedImage} contentFit="cover" />
                          <Pressable style={styles.removeImageButton} onPress={() => removeImage(idx)}>
                            <X size={14} color="#FFF" />
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  )}
                </>
              )}
            </ScrollView>

            <View style={styles.modalButtons}>
              <Pressable
                style={[styles.modalButton, { backgroundColor: mutedBg }]}
                onPress={() => setModalVisible(false)}
                disabled={isSaving}
              >
                <Text style={[styles.modalButtonText, { color: textColor }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalButton, { backgroundColor: accentColor }]}
                onPress={saveLog}
                disabled={isSaving}
              >
                <Text style={[styles.modalButtonText, { color: '#FFF' }]}>
                  {isSaving ? 'Saving...' : 'Save'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Loading Overlay */}
      {isSaving && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#FFF" />
          <Text style={{ color: '#FFF', marginTop: 12 }}>Processing...</Text>
        </View>
      )}
    </View>
  );
}

export default EnhancedDailyNotesScreen;
