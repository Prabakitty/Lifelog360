import { getAuthSession } from '@/lib/backend-auth';
import { Redirect } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

export default function Index() {
  const [target, setTarget] = useState<'auth' | 'tabs' | null>(null);

  useEffect(() => {
    let mounted = true;

    const bootstrap = async () => {
      try {
        const session = await getAuthSession();

        if (!mounted) {
          return;
        }

        setTarget(session?.user?.id ? 'tabs' : 'auth');
      } catch {
        if (!mounted) {
          return;
        }

        setTarget('auth');
      }
    };

    bootstrap();

    return () => {
      mounted = false;
    };
  }, []);

  if (!target) {
    return (
      <View style={styles.loaderWrap}>
        <ActivityIndicator color="#7DEAFF" />
      </View>
    );
  }

  if (target === 'tabs') {
    return <Redirect href="/(tabs)/daily-logs" />;
  }

  return <Redirect href="/AuthScreen" />;
}

const styles = StyleSheet.create({
  loaderWrap: {
    flex: 1,
    backgroundColor: '#07090F',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
