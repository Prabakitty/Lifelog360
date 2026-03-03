import { Ionicons } from '@expo/vector-icons';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Animated,
    Easing,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import type { DailyLogInput, LogImage } from '@/store/daily-logs-slice';

import { ImagePickerPreview } from './ImagePickerPreview';
import { MoodSelector } from './MoodSelector';
import { DailyLogFormValues, DailyLogsTheme, TAG_OPTIONS } from './types';

type AddLogBottomSheetProps = {
  visible: boolean;
  isSaving: boolean;
  theme: DailyLogsTheme;
  userId: string;
  editing?: DailyLogFormValues | null;
  onClose: () => void;
  onSave: (input: DailyLogInput) => Promise<void>;
};

const COMPRESS_QUALITY = 0.82;
const MAX_IMAGE_DIM = 900;

export function AddLogBottomSheet({
  visible,
  isSaving,
  theme,
  userId,
  editing,
  onClose,
  onSave,
}: AddLogBottomSheetProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [images, setImages] = useState<LogImage[]>([]);
  const [showSaved, setShowSaved] = useState(false);

  const savedAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      return;
    }

    setTitle(editing?.title ?? '');
    setContent(editing?.content ?? '');
    setMood(editing?.mood_emoji ?? null);
    setTags(editing?.tags ?? []);
    setImages(editing?.images ?? []);
  }, [visible, editing]);

  const sectionLabelStyle = useMemo(
    () => [styles.sectionLabel, { color: theme.textPrimary }],
    [theme.textPrimary],
  );

  const compressImage = async (uri: string): Promise<LogImage> => {
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: MAX_IMAGE_DIM } }],
      { compress: COMPRESS_QUALITY, format: ImageManipulator.SaveFormat.JPEG },
    );

    return {
      uri: result.uri,
      size_bytes: Math.floor((result.width * result.height) / 2),
    };
  };

  const handleCamera = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission required', 'Enable camera permission to capture images.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      mediaTypes: ['images'],
      quality: 0.9,
    });

    if (result.canceled || !result.assets[0]) {
      return;
    }

    const image = await compressImage(result.assets[0].uri);
    setImages((prev) => [...prev, image].slice(0, 5));
  };

  const handleGallery = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission required', 'Enable gallery access to select images.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsMultipleSelection: true,
      selectionLimit: Math.max(1, 5 - images.length),
      mediaTypes: ['images'],
      quality: 0.9,
    });

    if (result.canceled || result.assets.length === 0) {
      return;
    }

    const processed = await Promise.all(result.assets.map((asset) => compressImage(asset.uri)));
    setImages((prev) => [...prev, ...processed].slice(0, 5));
  };

  const toggleTag = (tag: string) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]));
  };

  const playSavedAnimation = () => {
    setShowSaved(true);
    savedAnim.setValue(0);
    Animated.timing(savedAnim, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setTimeout(() => {
        setShowSaved(false);
      }, 800);
    });
  };

  const handleSave = async () => {
    if (!content.trim()) {
      Alert.alert('Required', 'Description is required.');
      return;
    }

    await onSave({
      user_id: userId,
      title: title.trim(),
      content: content.trim(),
      mood_emoji: mood,
      tags,
      images,
      is_premium: images.length > 0,
    });

    playSavedAnimation();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: theme.cardBg, borderColor: theme.border }]}> 
          <View style={styles.handle} />
          <Text style={[styles.title, { color: theme.textPrimary }]}>
            {editing ? 'Edit Log' : 'Add Daily Log'}
          </Text>

          <ScrollView contentContainerStyle={styles.scrollContent}>
            <TextInput
              placeholder="Title (optional)"
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.textPrimary, borderColor: theme.border }]}
              value={title}
              onChangeText={setTitle}
            />

            <TextInput
              multiline
              placeholder="Write your day in a few lines..."
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, styles.description, { color: theme.textPrimary, borderColor: theme.border }]}
              value={content}
              onChangeText={setContent}
            />

            <Text style={sectionLabelStyle}>Mood</Text>
            <MoodSelector selectedMood={mood} onSelectMood={setMood} theme={theme} />

            <Text style={sectionLabelStyle}>Tags</Text>
            <View style={styles.tagsWrap}>
              {TAG_OPTIONS.map((tag) => {
                const active = tags.includes(tag);
                return (
                  <Pressable
                    key={tag}
                    style={[
                      styles.tag,
                      {
                        backgroundColor: active ? theme.accent : theme.chipBg,
                        borderColor: active ? theme.accent : theme.border,
                      },
                    ]}
                    onPress={() => toggleTag(tag)}
                  >
                    <Text style={[styles.tagText, { color: active ? '#FFFFFF' : theme.textPrimary }]}>{tag}</Text>
                  </Pressable>
                );
              })}
            </View>

            <ImagePickerPreview
              images={images}
              onCamera={handleCamera}
              onGallery={handleGallery}
              onRemove={(index) => setImages((prev) => prev.filter((_, i) => i != index))}
              theme={theme}
            />
          </ScrollView>

          <View style={styles.actions}>
            <Pressable style={[styles.actionBtn, { backgroundColor: theme.chipBg }]} onPress={onClose}>
              <Text style={[styles.actionText, { color: theme.textPrimary }]}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.actionBtn, styles.saveBtn, { backgroundColor: theme.accent }]}
              onPress={handleSave}
              disabled={isSaving}
            >
              {isSaving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveText}>Save</Text>}
            </Pressable>
          </View>

          {showSaved && (
            <Animated.View style={[styles.savedToast, { opacity: savedAnim, transform: [{ scale: savedAnim }] }]}> 
              <Ionicons name="checkmark-circle" size={16} color="#22C55E" />
              <Text style={styles.savedText}>Saved</Text>
            </Animated.View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.38)',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 20,
    maxHeight: '88%',
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: 4,
    backgroundColor: '#6B7280',
    alignSelf: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
  },
  scrollContent: {
    paddingBottom: 10,
    gap: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  description: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  actionBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 4,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '700',
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  savedToast: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0B1220',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  savedText: {
    color: '#E5E7EB',
    fontSize: 12,
    fontWeight: '700',
  },
});
