import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DailyLogsTheme, MOOD_OPTIONS } from './types';

type MoodSelectorProps = {
  selectedMood: string | null;
  onSelectMood: (emoji: string) => void;
  theme: DailyLogsTheme;
};

function MoodSelectorComponent({ selectedMood, onSelectMood, theme }: MoodSelectorProps) {
  return (
    <View style={styles.grid}>
      {MOOD_OPTIONS.map((emoji) => {
        const active = selectedMood === emoji;

        return (
          <Pressable
            key={emoji}
            style={[
              styles.item,
              {
                borderColor: active ? theme.accent : theme.border,
                backgroundColor: active ? theme.chipBg : 'transparent',
              },
            ]}
            onPress={() => onSelectMood(emoji)}
          >
            <Text style={styles.emoji}>{emoji}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  item: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 22,
  },
});

export const MoodSelector = memo(MoodSelectorComponent);
