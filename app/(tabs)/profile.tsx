import { useThemePreference } from '@/hooks/theme-preference';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useHybridAuth } from '@/src/hooks/useHybridAuth';
import { hybridSignOut } from '@/src/services/hybridAuthService';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Bell, CircleHelp, LogOut, Moon, ShieldCheck, UserRound } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1220',
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 26,
  },
  profileCard: {
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    marginBottom: 14,
  },
  profileInner: {
    padding: 16,
  },
  avatarWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  name: {
    fontSize: 24,
    fontWeight: '800',
    color: '#F6F9FF',
  },
  email: {
    fontSize: 13,
    color: '#B7C8E5',
    marginTop: 4,
    marginBottom: 12,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    borderRadius: 999,
    backgroundColor: 'rgba(110,231,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(110,231,255,0.45)',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipText: {
    color: '#DDF8FF',
    fontSize: 12,
    fontWeight: '700',
  },
  sectionCard: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    marginBottom: 12,
  },
  sectionInner: {
    padding: 14,
  },
  sectionTitle: {
    color: '#E8EFFF',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    gap: 12,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(79,140,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(123,92,255,0.35)',
  },
  rowTitle: {
    color: '#F4F8FF',
    fontSize: 14,
    fontWeight: '700',
  },
  rowSubtitle: {
    color: '#A9BCD9',
    fontSize: 12,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginVertical: 8,
  },
  statGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 12,
  },
  statValue: {
    color: '#F6F9FF',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 4,
  },
  statLabel: {
    color: '#A9BCD9',
    fontSize: 12,
    fontWeight: '600',
  },
  hintText: {
    color: '#95A6C4',
    fontSize: 12,
    marginTop: 8,
  },
});

export default function ProfileScreen() {
  const colorScheme = useColorScheme();
  const { themeMode, setThemeMode } = useThemePreference();
  const { user } = useHybridAuth();
  const displayName = user?.full_name?.trim() || user?.email?.split('@')[0] || 'User';
  const email = user?.email ?? '';
  const isDarkEnabled = themeMode === 'dark';
  const dynamicText = colorScheme === 'dark' ? '#F6F9FF' : '#0F172A';

  const onDarkModeToggle = (value: boolean) => {
    Haptics.selectionAsync();
    setThemeMode(value ? 'dark' : 'light');
  };

  const onRowPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const onLogout = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await hybridSignOut();
    router.replace('/HybridAuthScreen');
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0B1220', '#121A30', '#0A1020']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.profileCard}>
          <BlurView intensity={26} tint="dark" style={StyleSheet.absoluteFill} />
          <LinearGradient
            colors={['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.02)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.profileInner}>
            <View style={styles.avatarWrap}>
              <UserRound size={26} color="#DDEBFF" />
            </View>
            <Text style={styles.name}>{displayName}</Text>
            <Text style={styles.email}>{email || 'No email available'}</Text>
            <View style={styles.chipRow}>
              <View style={styles.chip}>
                <Text style={styles.chipText}>Premium</Text>
              </View>
              <View style={styles.chip}>
                <Text style={styles.chipText}>Cloud Synced</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={styles.sectionInner}>
            <Text style={styles.sectionTitle}>Today Snapshot</Text>
            <View style={styles.statGrid}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>9</Text>
                <Text style={styles.statLabel}>Day Streak</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>7</Text>
                <Text style={styles.statLabel}>Modules Updated</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={styles.sectionInner}>
            <Text style={styles.sectionTitle}>Preferences</Text>

            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <View style={styles.iconWrap}>
                  <Moon size={17} color="#DDEBFF" />
                </View>
                <View>
                  <Text style={styles.rowTitle}>Dark Mode</Text>
                  <Text style={styles.rowSubtitle}>Apply dark theme across the full app</Text>
                </View>
              </View>
              <Switch
                value={isDarkEnabled}
                onValueChange={onDarkModeToggle}
                thumbColor={isDarkEnabled ? '#EAF4FF' : '#E5E7EB'}
                trackColor={{ false: '#64748B', true: '#4F8CFF' }}
              />
            </View>

            <View style={styles.divider} />

            <Pressable onPress={onRowPress} style={styles.row}>
              <View style={styles.rowLeft}>
                <View style={styles.iconWrap}>
                  <Bell size={17} color="#DDEBFF" />
                </View>
                <View>
                  <Text style={styles.rowTitle}>Notifications</Text>
                  <Text style={styles.rowSubtitle}>Smart reminders and updates</Text>
                </View>
              </View>
              <Text style={[styles.rowSubtitle, { color: dynamicText }]}>Enabled</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={styles.sectionInner}>
            <Text style={styles.sectionTitle}>Security & Help</Text>
            <Pressable onPress={onRowPress} style={styles.row}>
              <View style={styles.rowLeft}>
                <View style={styles.iconWrap}>
                  <ShieldCheck size={17} color="#DDEBFF" />
                </View>
                <View>
                  <Text style={styles.rowTitle}>Privacy & Backup</Text>
                  <Text style={styles.rowSubtitle}>Manage data protection settings</Text>
                </View>
              </View>
            </Pressable>

            <View style={styles.divider} />

            <Pressable onPress={onRowPress} style={styles.row}>
              <View style={styles.rowLeft}>
                <View style={styles.iconWrap}>
                  <CircleHelp size={17} color="#DDEBFF" />
                </View>
                <View>
                  <Text style={styles.rowTitle}>Help & Support</Text>
                  <Text style={styles.rowSubtitle}>FAQs, contact and feedback</Text>
                </View>
              </View>
            </Pressable>

            <View style={styles.divider} />

            <Pressable onPress={onLogout} style={styles.row}>
              <View style={styles.rowLeft}>
                <View style={styles.iconWrap}>
                  <LogOut size={17} color="#DDEBFF" />
                </View>
                <View>
                  <Text style={styles.rowTitle}>Logout</Text>
                  <Text style={styles.rowSubtitle}>Sign out from this device</Text>
                </View>
              </View>
            </Pressable>
            <Text style={styles.hintText}>More profile actions can be connected here later.</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
