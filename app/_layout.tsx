import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import 'react-native-reanimated';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Provider as ReduxProvider } from 'react-redux';

import { ThemePreferenceProvider } from '@/hooks/theme-preference';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { store } from '@/store';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  return (
    <ReduxProvider store={store}>
      <ThemePreferenceProvider>
        <RootLayoutContent />
      </ThemePreferenceProvider>
    </ReduxProvider>
  );
}

function RootLayoutContent() {
  const colorScheme = useColorScheme();
  const segments = useSegments();

  const defaultBg = colorScheme === 'dark' ? '#0F1115' : '#F6F7FB';

  const topInsetColor = React.useMemo(() => {
    const [rootSegment, tabSegment, nestedSegment] = segments;

    if (rootSegment === '(tabs)') {
      if (tabSegment === 'daily-logs') {
        if (!nestedSegment || nestedSegment === 'index') {
          return '#0A0F1C';
        }
        return defaultBg;
      }

      if (tabSegment === 'profile') {
        return '#0B1220';
      }

      return defaultBg;
    }

    return defaultBg;
  }, [segments, defaultBg]);

  return (
    <SafeAreaProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <SafeAreaView style={{ flex: 1, backgroundColor: topInsetColor }} edges={['top']}>
          <Stack>
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="HybridAuthScreen" options={{ headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="HybridSignupScreen" options={{ headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="AuthScreen" options={{ headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="signup" options={{ headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
          </Stack>
        </SafeAreaView>
        <StatusBar
          style={colorScheme === 'dark' ? 'light' : 'dark'}
          backgroundColor={topInsetColor}
          translucent={false}
        />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
