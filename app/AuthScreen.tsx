import { getAuthSession, loginWithBackend } from '@/lib/backend-auth';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Lock, Mail, Sparkles } from 'lucide-react-native';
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

function mapRuntimeError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? '');

  if (/unable to reach backend api/i.test(message)) {
    return 'Unable to reach backend API. Ensure backend is running and phone can access your PC IP.';
  }

  if (message.trim()) {
    return message;
  }

  return 'Something went wrong. Please try again.';
}

export default function AuthScreen() {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [errorMessage, setErrorMessage] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);

  const screenOpacity = useSharedValue(0);
  const screenShift = useSharedValue(14);

  React.useEffect(() => {
    screenOpacity.value = withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) });
    screenShift.value = withTiming(0, { duration: 650, easing: Easing.out(Easing.cubic) });
  }, [screenOpacity, screenShift]);

  React.useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      try {
        const session = await getAuthSession();
        if (mounted && session?.user?.id) {
          router.replace('/(tabs)/daily-logs');
        }
      } catch {
        // Ignore startup auth check errors; login flow still works.
      }
    };

    checkSession();

    return () => {
      mounted = false;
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

      await loginWithBackend(email.trim().toLowerCase(), password);

      router.replace('/(tabs)/daily-logs');
    } catch (error) {
      setErrorMessage(mapRuntimeError(error));
    } finally {
      setIsLoading(false);
    }
  };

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
            <Animated.View entering={FadeIn.duration(450)} style={styles.headerWrap}>
              <Text style={styles.badge}>✨ LifeLog360 Premium</Text>
              <Text style={styles.title}>Welcome Back 👋</Text>
              <Text style={styles.subtitle}>Login to continue your journey.</Text>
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

              <Pressable
                style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
                onPress={onLogin}
                disabled={isLoading}>
                {isLoading ? (
                  <ActivityIndicator color="#0C101A" />
                ) : (
                  <Text style={styles.submitText}>Log In 🚀</Text>
                )}
              </Pressable>

              <Pressable onPress={() => router.push('/signup')} style={styles.switchRow}>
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
  headerWrap: {
    gap: 8,
  },
  badge: {
    color: '#9AC4FF',
    fontSize: 12,
    letterSpacing: 0.4,
    fontWeight: '700',
  },
  title: {
    color: '#F9FAFB',
    fontSize: 28,
    fontWeight: '800',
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
