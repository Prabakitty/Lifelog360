import { Stack } from 'expo-router';
import React from 'react';

export default function DailyLogsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="daily-notes" />
      <Stack.Screen name="steps-count" />
      <Stack.Screen name="mood-tracker" />
      <Stack.Screen name="financial-logs" />
      <Stack.Screen name="reminders" />
      <Stack.Screen name="screen-time" />
      <Stack.Screen name="app-activity" />
    </Stack>
  );
}
