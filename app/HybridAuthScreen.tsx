/**
 * Hybrid Authentication Screen for LifeLog360
 * Works online (Supabase) and offline (local SQLite)
 */

import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Lock, Mail, Sparkles, Wifi, WifiOff } from 'lucide-react-native';
import React from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import Animated, {
    Easing,
    FadeIn,
    FadeInDown,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated';

import { initializeDatabase } from '@/src/database/sqlite';
import {
    getHybridSession,
    hybridResetPassword,
    hybridSignIn,
    initHybridAuth,
} from '@/src/services/hybridAuthService';
import { initNetworkMonitoring, isOnline } from '@/src/services/networkService';

const DAILY_QUOTES = [
  '🌱 Small daily progress builds a powerful life.',
  '🔥 Discipline today creates freedom tomorrow.',
  '✨ Your future is shaped by what you do now.',
  '💪 Consistency beats intensity every single time.',
  '🚀 LifeLog360 + you = unstoppable growth.',
  '🧠 Train your mind. Your body and habits follow.',
  '🌈 One good decision today can change your week.',
];

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function HybridAuthScreen() {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [errorMessage, setErrorMessage] = React.useState('');
  const [infoMessage, setInfoMessage] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);
  const [isInitialized, setIsInitialized] = React.useState(false);
  const [networkOnline, setNetworkOnline] = React.useState(true);

  const screenOpacity = useSharedValue(0);
  const screenShift = useSharedValue(14);

  React.useEffect(() => {
    screenOpacity.value = withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) });
    screenShift.value = withTiming(0, { duration: 650, easing: Easing.out(Easing.cubic) });
  }, [screenOpacity, screenShift]);

  // Initialize the hybrid auth system
  React.useEffect(() => {
    let mounted = true;
    let cleanupAuth: (() => void) | undefined;

    const initialize = async () => {
      try {
        // Initialize database first
        await initializeDatabase();
        
        // Initialize network monitoring
        initNetworkMonitoring();
        
        // Initialize hybrid auth
        cleanupAuth = initHybridAuth();
        
        // Check for existing session
        const session = await getHybridSession();
        if (mounted && session?.user?.id) {
          router.replace('/(tabs)/daily-logs');
          return;
        }
      } catch (err) {
        console.error('[HybridAuth] Init error:', err);
      }

      if (mounted) {
        setIsInitialized(true);
        setNetworkOnline(isOnline());
      }
    };

    initialize();

    // Poll network status
    const networkPoll = setInterval(() => {
      if (mounted) {
        setNetworkOnline(isOnline());
      }
    }, 3000);

    return () => {
      mounted = false;
      clearInterval(networkPoll);
      cleanupAuth?.();
    };
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: screenOpacity.value,
    transform: [{ translateY: screenShift.value }],
  }));

  const quote = React.useMemo(() => {
    const day = new Date().getDate();
    return DAILY_QUOTES[day % DAILY_QUOTES.length];
  }, []);

  const onLogin = async () => {
    setErrorMessage('');
    setInfoMessage('');

    if (!email.trim()) {
      setErrorMessage('Please enter your email.');
      return;
    }

    if (!isValidEmail(email.trim())) {
      setErrorMessage('Invalid email format.');
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    try {
      setIsLoading(true);

      const result = await hybridSignIn(email.trim(), password);

      if (!result.success) {
        setErrorMessage(result.error ?? 'Login failed. Please try again.');
        return;
      }

      router.replace('/(tabs)/daily-logs');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Login failed';
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  };

  const onForgotPassword = async () => {
    setErrorMessage('');
    setInfoMessage('');

    if (!email.trim()) {
      setErrorMessage('Enter your email first, then tap Forgot Password.');
      return;
    }

    if (!isValidEmail(email.trim())) {
      setErrorMessage('Invalid email format.');
      return;
    }

    try {
      setIsLoading(true);
      const result = await hybridResetPassword(email.trim());
      if (!result.success) {
        setErrorMessage(result.error ?? 'Could not send reset link.');
        return;
      }

      setInfoMessage('Password reset link sent. Please check your email inbox.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isInitialized) {
    return (
      <LinearGradient colors={['#07090F', '#0F1118', '#121212']} style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#7DEAFF" />
        <Text style={styles.loadingText}>Initializing LifeLog360...</Text>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#07090F', '#0F1118', '#121212']} style={styles.background}>
      <View pointerEvents="none" style={styles.backgroundOrbs}>
        <View style={styles.orbPrimary} />
        <View style={styles.orbSecondary} />
      </View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Animated.View style={[styles.container, animatedStyle]}>
            {/* Network Status Indicator */}
            <View style={[styles.networkBadge, networkOnline ? styles.networkOnline : styles.networkOffline]}>
              {networkOnline ? (
                <>
                  <Wifi size={14} color="#34D399" />
                  <Text style={[styles.networkText, { color: '#34D399' }]}>Online</Text>
                </>
              ) : (
                <>
                  <WifiOff size={14} color="#FBBF24" />
                  <Text style={[styles.networkText, { color: '#FBBF24' }]}>Offline Mode</Text>
                </>
              )}
            </View>

            <Animated.View entering={FadeIn.duration(450)} style={styles.headerWrap}>
              <Text style={styles.badge}>LIFELOG360 • YOUR GROWTH COMPANION</Text>
              <Text style={styles.title}>Welcome Back</Text>
              <Text style={styles.subtitle}>
                {networkOnline 
                  ? 'Sign in to continue your journey.' 
                  : 'Sign in offline to continue tracking.'}
              </Text>
              <View style={styles.quoteCard}>
                <Sparkles size={16} color="#FDE68A" />
                <Text style={styles.quoteText}>{quote}</Text>
              </View>
            </Animated.View>

            <View style={styles.formCard}>
              <View style={styles.inputWrap}>
                <Mail size={18} color="#9AA4B2" />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Email"
                  placeholderTextColor="#8F9AA8"
                  style={styles.input}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>

              <View style={styles.inputWrap}>
                <Lock size={18} color="#9AA4B2" />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Password"
                  placeholderTextColor="#8F9AA8"
                  style={styles.input}
                  secureTextEntry
                />
              </View>

              {!!errorMessage && (
                <Animated.Text entering={FadeInDown.duration(180)} style={styles.errorText}>
                  {errorMessage}
                </Animated.Text>
              )}

              {!!infoMessage && (
                <Animated.Text entering={FadeInDown.duration(180)} style={styles.infoText}>
                  {infoMessage}
                </Animated.Text>
              )}

              <Pressable
                style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
                onPress={onLogin}
                disabled={isLoading}>
                {isLoading ? (
                  <ActivityIndicator color="#0C101A" />
                ) : (
                  <Text style={styles.submitText}>
                    {networkOnline ? 'Sign In' : 'Sign In Offline'}
                  </Text>
                )}
              </Pressable>

              <Pressable onPress={() => { void onForgotPassword(); }} style={styles.forgotRow}>
                <Text style={styles.forgotLink}>Forgot Password?</Text>
              </Pressable>

              <Pressable onPress={() => router.push('/HybridSignupScreen')} style={styles.switchRow}>
                <Text style={styles.switchText}>Don&apos;t have an account? </Text>
                <Text style={styles.switchLink}>Sign Up</Text>
              </Pressable>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    color: '#B7BDC8',
    fontSize: 14,
  },
  backgroundOrbs: {
    ...StyleSheet.absoluteFillObject,
  },
  orbPrimary: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(86, 213, 255, 0.2)',
    top: -120,
    right: -80,
  },
  orbSecondary: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(125, 90, 255, 0.2)',
    bottom: -120,
    left: -80,
  },
  keyboardView: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 28,
  },
  container: {
    gap: 18,
  },
  networkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  networkOnline: {
    backgroundColor: 'rgba(52, 211, 153, 0.1)',
    borderColor: 'rgba(52, 211, 153, 0.3)',
  },
  networkOffline: {
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    borderColor: 'rgba(251, 191, 36, 0.3)',
  },
  networkText: {
    fontSize: 12,
    fontWeight: '600',
  },
  headerWrap: {
    gap: 8,
  },
  badge: {
    color: '#7DEAFF',
    fontSize: 11,
    letterSpacing: 1.2,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  title: {
    color: '#F9FAFB',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: '#B7BDC8',
    fontSize: 14,
    lineHeight: 20,
  },
  quoteCard: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  quoteText: {
    color: '#E4E8F1',
    fontSize: 13,
    flex: 1,
  },
  formCard: {
    borderRadius: 24,
    padding: 16,
    gap: 12,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    backgroundColor: 'rgba(16, 18, 28, 0.7)',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  inputWrap: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    color: '#F9FAFB',
    fontSize: 15,
  },
  errorText: {
    color: '#F87171',
    fontSize: 13,
    marginTop: 2,
  },
  infoText: {
    color: '#34D399',
    fontSize: 13,
    marginTop: 2,
  },
  submitButton: {
    marginTop: 4,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#7DEAFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitText: {
    color: '#0C101A',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  switchRow: {
    marginTop: 6,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
  },
  forgotRow: {
    marginTop: 12,
    alignItems: 'center',
  },
  forgotLink: {
    color: '#7DEAFF',
    fontSize: 13,
    fontWeight: '700',
  },
  switchText: {
    color: '#B7BDC8',
    fontSize: 13,
  },
  switchLink: {
    color: '#7DEAFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
