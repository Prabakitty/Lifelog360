import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import React, { memo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { LogImage } from '@/store/daily-logs-slice';

import { DailyLogsTheme, MAX_IMAGES_PER_LOG } from './types';

type ImagePickerPreviewProps = {
  images: LogImage[];
  onCamera: () => void;
  onGallery: () => void;
  onRemove: (index: number) => void;
  theme: DailyLogsTheme;
};

function ImagePickerPreviewComponent({
  images,
  onCamera,
  onGallery,
  onRemove,
  theme,
}: ImagePickerPreviewProps) {
  const limitReached = images.length >= MAX_IMAGES_PER_LOG;

  return (
    <View>
      <View style={styles.rowHeader}>
        <Text style={[styles.label, { color: theme.textPrimary }]}>Images</Text>
        <Text style={[styles.counter, { color: theme.textSecondary }]}>
          {images.length}/{MAX_IMAGES_PER_LOG}
        </Text>
      </View>

      <View style={styles.rowButtons}>
        <Pressable
          style={[styles.button, { borderColor: theme.border, backgroundColor: theme.chipBg }]}
          onPress={onCamera}
          disabled={limitReached}
        >
          <Ionicons name="camera-outline" size={16} color={theme.textPrimary} />
          <Text style={[styles.buttonText, { color: theme.textPrimary }]}>Camera</Text>
        </Pressable>

        <Pressable
          style={[styles.button, { borderColor: theme.border, backgroundColor: theme.chipBg }]}
          onPress={onGallery}
          disabled={limitReached}
        >
          <Ionicons name="images-outline" size={16} color={theme.textPrimary} />
          <Text style={[styles.buttonText, { color: theme.textPrimary }]}>Gallery</Text>
        </Pressable>
      </View>

      {images.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.previewRow}>
          {images.map((image, index) => (
            <View key={`${image.uri}-${index}`} style={styles.previewItem}>
              <ExpoImage source={{ uri: image.uri }} style={styles.previewImage} contentFit="cover" />
              <Pressable style={styles.removeButton} onPress={() => onRemove(index)}>
                <Ionicons name="close" size={12} color="#FFFFFF" />
              </Pressable>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
  },
  counter: {
    fontSize: 12,
    fontWeight: '600',
  },
  rowButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  previewRow: {
    paddingTop: 12,
    gap: 10,
  },
  previewItem: {
    position: 'relative',
  },
  previewImage: {
    width: 72,
    height: 72,
    borderRadius: 14,
  },
  removeButton: {
    position: 'absolute',
    right: -6,
    top: -6,
    backgroundColor: '#EF4444',
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export const ImagePickerPreview = memo(ImagePickerPreviewComponent);
