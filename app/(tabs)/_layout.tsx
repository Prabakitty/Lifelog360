import { PremiumTabBar } from '@/components/premium-tab-bar';
import { getAuthSession, subscribeAuthSession } from '@/lib/backend-auth';
import { Ionicons } from '@expo/vector-icons';
import { router, Tabs } from 'expo-router';
import React from 'react';
import { ActivityIndicator, View } from 'react-native';

export default function TabLayout() {
  const [isCheckingAuth, setIsCheckingAuth] = React.useState(true);

  React.useEffect(() => {
    let mounted = true;

    const ensureAuth = async () => {
      try {
        const session = await getAuthSession();

        if (!mounted) {
          return;
        }

        if (!session?.user?.id) {
          router.replace('/AuthScreen');
          return;
        }

        setIsCheckingAuth(false);
      } catch {
        if (!mounted) {
          return;
        }

        setIsCheckingAuth(false);
        router.replace('/AuthScreen');
      }
    };

    ensureAuth();

    const unsubscribe = subscribeAuthSession((session) => {
      if (!session?.user?.id) {
        router.replace('/AuthScreen');
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  if (isCheckingAuth) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#07090F' }}>
        <ActivityIndicator color="#7DEAFF" />
      </View>
    );
  }

  return (
    <Tabs
      tabBar={(props) => <PremiumTabBar {...props} />}
      screenOptions={{
        tabBarActiveTintColor: '#7DEAFF',
        tabBarInactiveTintColor: '#9CA3AF',
        headerShown: false,
        tabBarShowLabel: false,
        sceneStyle: {
          paddingBottom: 104,
        },
        tabBarStyle: {
          backgroundColor: 'transparent',
          borderTopColor: 'transparent',
          borderTopWidth: 0,
          elevation: 0,
          height: 0,
          paddingBottom: 0,
          paddingTop: 0,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
        },
      }}>
      <Tabs.Screen
        name="daily-logs"
        options={{
          title: 'Daily Logs',
          tabBarIcon: ({ color, size }) => <Ionicons name="document-text" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="habit-tracker"
        options={{
          title: 'Habit Tracker',
          tabBarIcon: ({ color, size }) => <Ionicons name="checkmark-circle" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="analytics"
        options={{
          title: 'Analytics',
          tabBarIcon: ({ color, size }) => <Ionicons name="bar-chart" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="chatbot"
        options={{
          title: 'Chatbot',
          tabBarIcon: ({ color, size }) => <Ionicons name="chatbubble-ellipses" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="reminders"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
