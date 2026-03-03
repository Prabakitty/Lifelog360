import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';

export default function ChatbotScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const textColor = isDark ? '#F5F5F5' : '#1A1A1A';
  const mutedText = isDark ? '#A0A5B1' : '#6B7280';
  const bgColor = isDark ? '#0F1115' : '#F6F7FB';
  const cardColor = isDark ? '#171A21' : '#FFFFFF';
  const borderColor = isDark ? '#2A2F3A' : '#E3E6EF';
  const accentColor = '#3B82F6';

  return (
    <View style={[styles.screen, { backgroundColor: bgColor }]}>
      <View style={[styles.card, { backgroundColor: cardColor, borderColor }]}> 
        <View style={[styles.iconWrap, { backgroundColor: `${accentColor}22` }]}> 
          <Ionicons name="chatbubble-ellipses" size={30} color={accentColor} />
        </View>
        <Text style={[styles.title, { color: textColor }]}>LifeLog Chatbot</Text>
        <Text style={[styles.subtitle, { color: mutedText }]}>Chat assistant page is ready. You can build your LifeLog AI chatbot here next.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
