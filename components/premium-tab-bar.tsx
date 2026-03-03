import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from 'react-native-reanimated';

type IconProps = {
  focused: boolean;
  color: string;
  size: number;
};

function AnimatedIcon({ focused, renderIcon }: { focused: boolean; renderIcon: (props: IconProps) => React.ReactNode }) {
  const scale = useSharedValue(focused ? 1 : 0.9);
  const glow = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    scale.value = withSpring(focused ? 1 : 0.9, { damping: 15, stiffness: 220 });
    glow.value = withTiming(focused ? 1 : 0, { duration: 220, easing: Easing.out(Easing.cubic) });
  }, [focused, glow, scale]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
  }));

  return (
    <View style={styles.iconShell}>
      <Animated.View style={[styles.iconGlow, glowStyle]} />
      <Animated.View style={iconStyle}>
        {renderIcon({
          focused,
          color: focused ? '#EAF4FF' : '#9BAACC',
          size: 22,
        })}
      </Animated.View>
    </View>
  );
}

export function PremiumTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const [barWidth, setBarWidth] = useState(0);
  const visibleRoutes = useMemo(
    () =>
      state.routes.filter(
        (route) =>
          route.name !== 'reminders' && descriptors[route.key]?.options?.href !== null,
      ),
    [descriptors, state.routes],
  );
  const tabCount = visibleRoutes.length;
  const indicatorX = useSharedValue(0);

  const tabWidth = useMemo(() => {
    if (!barWidth || tabCount === 0) {
      return 0;
    }
    return (barWidth - 16) / tabCount;
  }, [barWidth, tabCount]);

  useEffect(() => {
    if (!tabWidth) {
      return;
    }
    const activeRouteKey = state.routes[state.index]?.key;
    const visibleIndex = visibleRoutes.findIndex((route) => route.key === activeRouteKey);
    if (visibleIndex < 0) {
      return;
    }

    indicatorX.value = withSpring(8 + visibleIndex * tabWidth + 5, {
      damping: 16,
      stiffness: 180,
      mass: 0.7,
    });
  }, [indicatorX, state.index, state.routes, tabWidth, visibleRoutes]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
    width: Math.max(44, tabWidth - 12),
  }));

  return (
    <View pointerEvents="box-none" style={styles.wrap}>
      <View style={styles.shadowLayer} />
      <View
        onLayout={(event) => setBarWidth(event.nativeEvent.layout.width)}
        style={styles.container}
      >
        <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} />
        <Animated.View style={[styles.indicator, indicatorStyle]} />

        {visibleRoutes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.routes[state.index]?.key === route.key;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            Haptics.selectionAsync();

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          const tabBarIcon = options.tabBarIcon;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              testID={options.tabBarButtonTestID}
              onPress={onPress}
              onLongPress={onLongPress}
              style={styles.item}
            >
              {tabBarIcon ? (
                <AnimatedIcon
                  focused={isFocused}
                  renderIcon={(props) => tabBarIcon(props)}
                />
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: Platform.select({ ios: 24, android: 14, default: 14 }),
  },
  shadowLayer: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 30,
    backgroundColor: 'rgba(79,140,255,0.14)',
    shadowColor: '#4F8CFF',
    shadowOpacity: 0.34,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 14,
  },
  container: {
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
    backgroundColor: 'rgba(12,21,38,0.72)',
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  indicator: {
    position: 'absolute',
    top: 8,
    bottom: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(123,92,255,0.32)',
    borderWidth: 1,
    borderColor: 'rgba(110,231,255,0.65)',
    shadowColor: '#6EE7FF',
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  item: {
    flex: 1,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconShell: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGlow: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 999,
    backgroundColor: 'rgba(110,231,255,0.35)',
    shadowColor: '#6EE7FF',
    shadowOpacity: 0.6,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
});