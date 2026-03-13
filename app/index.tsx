import { initializeDatabase } from '@/src/database/sqlite';
import { getHybridSession, initHybridAuth } from '@/src/services/hybridAuthService';
import { initNetworkMonitoring } from '@/src/services/networkService';
import { Redirect } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

export default function Index() {
  const [target, setTarget] = useState<'auth' | 'tabs' | null>(null);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    let cleanupAuth: (() => void) | undefined;

    const bootstrap = async () => {
      try {
        // Initialize the offline-first system
        await initializeDatabase();
        initNetworkMonitoring();
        cleanupAuth = initHybridAuth();

        // Check for existing session
        const session = await getHybridSession();

        if (!mounted) {
          return;
        }

        setTarget(session?.user?.id ? 'tabs' : 'auth');
      } catch (err) {
        console.error('[Index] Bootstrap error:', err);
        if (!mounted) {
          return;
        }

        // Even if init fails, allow login (offline-first)
        setTarget('auth');
        setInitError(err instanceof Error ? err.message : 'Initialization failed');
      }
    };

    bootstrap();

    return () => {
      mounted = false;
      cleanupAuth?.();
    };
  }, []);

  if (!target) {
    return (
      <View style={styles.loaderWrap}>
        <ActivityIndicator color="#7DEAFF" size="large" />
        <Text style={styles.loaderText}>Initializing LifeLog360...</Text>
      </View>
    );
  }

  if (target === 'tabs') {
    return <Redirect href="/(tabs)/daily-logs" />;
  }

  // Use the new HybridAuthScreen
  return <Redirect href="/HybridAuthScreen" />;
}

const styles = StyleSheet.create({
  loaderWrap: {
    flex: 1,
    backgroundColor: '#07090F',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  loaderText: {
    color: '#B7BDC8',
    fontSize: 14,
    marginTop: 8,
  },
});
