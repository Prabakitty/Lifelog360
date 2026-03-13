/**
 * Hybrid Authentication Service for LifeLog360
 * Supports both Supabase (online) and local SQLite (offline) authentication
 * 
 * - Online: Uses Supabase Auth for cloud sync
 * - Offline: Uses local SQLite database
 * - Auto-syncs when connection is restored
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateId, getDatabase, nowISO } from '../database/sqlite';
import type { LocalUser } from '../database/types';
import { addNetworkListener, isOnline } from './networkService';
import {
    onAuthStateChange,
    resetPassword as supabaseResetPassword,
    signIn as supabaseSignIn,
    signOut as supabaseSignOut,
    signUp as supabaseSignUp,
    type User
} from './supabase';

const AUTH_SESSION_KEY = 'lifelog360.hybrid.auth.session';

const FALLBACK_SIGNUP_ERROR_PATTERNS = [
  'network request failed',
  'failed to fetch',
  'fetch failed',
  'timed out',
  'timeout',
];

const USER_SCOPED_TABLES = [
  'habits',
  'daily_notes',
  'sleep_logs',
  'water_logs',
  'financial_logs',
  'mood_logs',
  'steps_logs',
] as const;

export interface HybridAuthSession {
  user: LocalUser;
  accessToken: string;
  tokenType: 'bearer';
  expiresAt: number;
  isOffline: boolean;
  loggedInAt: string;
}

// Current session
let currentSession: HybridAuthSession | null = null;

// Listeners for auth state changes
const authListeners = new Set<(session: HybridAuthSession | null) => void>();

/**
 * Emit auth state change to all listeners
 */
function emitAuthChange(session: HybridAuthSession | null) {
  currentSession = session;
  authListeners.forEach((listener) => listener(session));
}

/**
 * Convert Supabase user to local user format
 */
function convertToLocalUser(supabaseUser: User): LocalUser {
  return {
    id: supabaseUser.id,
    full_name: supabaseUser.user_metadata?.full_name ?? supabaseUser.email?.split('@')[0] ?? 'User',
    email: supabaseUser.email ?? '',
    created_at: supabaseUser.created_at,
  };
}

/**
 * Create a simple offline token (for local auth only)
 */
function createOfflineToken(userId: string): string {
  const payload = {
    sub: userId,
    iat: Date.now(),
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
    offline: true,
  };
  return btoa(JSON.stringify(payload));
}

/**
 * Hash password for local storage (simple hash for offline use)
 */
async function hashPassword(password: string): Promise<string> {
  // Prefer WebCrypto if available; fallback to deterministic JS hash in RN.
  const salted = `${password}lifelog360-salt`;
  const webCrypto = (globalThis as { crypto?: { subtle?: { digest: (algorithm: string, data: Uint8Array) => Promise<ArrayBuffer> } } }).crypto;

  if (webCrypto?.subtle?.digest) {
    const encoder = new TextEncoder();
    const data = encoder.encode(salted);
    const hashBuffer = await webCrypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  // djb2-like fallback for environments without crypto.subtle.
  let hash = 5381;
  for (let i = 0; i < salted.length; i += 1) {
    hash = (hash * 33) ^ salted.charCodeAt(i);
  }

  return Math.abs(hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Move local data from offline user id to cloud user id.
 * This is required when user signed up in offline fallback mode first.
 */
async function migrateLocalUserData(oldUserId: string, newUserId: string): Promise<void> {
  if (!oldUserId || !newUserId || oldUserId === newUserId) {
    return;
  }

  const database = await getDatabase();

  try {
    await database.execAsync('BEGIN IMMEDIATE TRANSACTION;');

    // steps_logs has UNIQUE(user_id, log_date). Remove old duplicates before id swap.
    await database.runAsync(
      `DELETE FROM steps_logs
       WHERE user_id = ?
         AND log_date IN (SELECT log_date FROM steps_logs WHERE user_id = ?)`,
      [oldUserId, newUserId]
    );

    for (const tableName of USER_SCOPED_TABLES) {
      await database.runAsync(
        `UPDATE ${tableName} SET user_id = ?, synced = 0 WHERE user_id = ?`,
        [newUserId, oldUserId]
      );
    }

    // Update pending queue payloads so retries use the cloud user id.
    const queueItems = await database.getAllAsync<{ rowid: number; payload: string }>(
      `SELECT rowid, payload FROM sync_queue WHERE payload LIKE ?`,
      [`%${oldUserId}%`]
    );

    for (const item of queueItems) {
      try {
        const parsed = JSON.parse(item.payload) as { user_id?: string };
        if (parsed && parsed.user_id === oldUserId) {
          parsed.user_id = newUserId;
          await database.runAsync(
            `UPDATE sync_queue SET payload = ? WHERE rowid = ?`,
            [JSON.stringify(parsed), item.rowid]
          );
        }
      } catch {
        // Ignore malformed queue payloads.
      }
    }

    await database.runAsync(`DELETE FROM users WHERE id = ?`, [oldUserId]);
    await database.execAsync('COMMIT;');
    console.log('[HybridAuth] Migrated local data to cloud user id:', oldUserId, '->', newUserId);
  } catch (error) {
    try {
      await database.execAsync('ROLLBACK;');
    } catch {
      // Ignore rollback errors.
    }
    console.error('[HybridAuth] Failed to migrate local data to cloud user id:', error);
    throw error;
  }
}

function normalizeAuthErrorMessage(
  message: string,
  flow: 'signup' | 'signin' | 'reset' = 'signup'
): string {
  const text = message.toLowerCase();

  if (
    text.includes('already registered') ||
    text.includes('already exists') ||
    text.includes('user already registered')
  ) {
    return 'This email is already registered. Please log in.';
  }

  if (text.includes('email rate limit exceeded') || text.includes('rate limit')) {
    if (flow === 'signin') {
      return 'Too many login attempts. Please wait 60 seconds and try again.';
    }

    if (flow === 'reset') {
      return 'Too many reset requests. Please wait 60 seconds and try again.';
    }

    return 'Too many signup attempts. Please wait 60 seconds and try again.';
  }

  return message;
}

/**
 * Save user to local SQLite database
 */
async function saveUserLocally(user: LocalUser, passwordHash?: string): Promise<void> {
  const database = await getDatabase();

  const existingByEmail = await database.getFirstAsync<{ id: string }>(
    `SELECT id FROM users WHERE email = ? COLLATE NOCASE LIMIT 1`,
    [user.email]
  );

  if (existingByEmail?.id && existingByEmail.id !== user.id) {
    await migrateLocalUserData(existingByEmail.id, user.id);
  }

  // Avoid INSERT OR REPLACE because it may delete old rows and trigger FK failures.
  await database.runAsync(
    `INSERT INTO users (id, full_name, email, created_at, synced)
     VALUES (?, ?, ?, ?, 1)
     ON CONFLICT(id) DO UPDATE SET
       full_name = excluded.full_name,
       email = excluded.email,
       created_at = excluded.created_at,
       synced = 1`,
    [user.id, user.full_name, user.email, user.created_at]
  );

  if (passwordHash) {
    // Store password hash separately for offline login
    await AsyncStorage.setItem(
      `lifelog360.user.hash.${user.email.toLowerCase()}`,
      passwordHash
    );
  }

  console.log('[HybridAuth] User saved locally:', user.email);
}

/**
 * Get user from local SQLite database
 */
async function getLocalUser(email: string): Promise<LocalUser | null> {
  const database = await getDatabase();

  return database.getFirstAsync<LocalUser>(
    `SELECT * FROM users WHERE email = ? COLLATE NOCASE`,
    [email.toLowerCase()]
  );
}

/**
 * Get user by ID from local database
 */
async function getLocalUserById(userId: string): Promise<LocalUser | null> {
  const database = await getDatabase();

  return database.getFirstAsync<LocalUser>(
    `SELECT * FROM users WHERE id = ?`,
    [userId]
  );
}

/**
 * Save session to AsyncStorage
 */
async function saveSession(session: HybridAuthSession): Promise<void> {
  await AsyncStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
}

/**
 * Load session from AsyncStorage
 */
async function loadSession(): Promise<HybridAuthSession | null> {
  const stored = await AsyncStorage.getItem(AUTH_SESSION_KEY);
  if (!stored) return null;

  try {
    const session = JSON.parse(stored) as HybridAuthSession;
    
    // Check if session is expired
    if (session.expiresAt && session.expiresAt < Date.now()) {
      await AsyncStorage.removeItem(AUTH_SESSION_KEY);
      return null;
    }
    
    return session;
  } catch {
    return null;
  }
}

/**
 * Clear session from AsyncStorage
 */
async function clearSession(): Promise<void> {
  await AsyncStorage.removeItem(AUTH_SESSION_KEY);
}

function shouldFallbackToLocalSignup(errorMessage: string): boolean {
  const normalized = errorMessage.toLowerCase();
  return FALLBACK_SIGNUP_ERROR_PATTERNS.some((pattern) => normalized.includes(pattern));
}

async function createOfflineAccount(
  normalizedEmail: string,
  password: string,
  fullName: string
): Promise<{ success: boolean; error?: string; user?: LocalUser }> {
  const existingUser = await getLocalUser(normalizedEmail);
  if (existingUser) {
    return { success: false, error: 'An account with this email already exists.' };
  }

  const userId = generateId();
  const now = nowISO();
  const passwordHash = await hashPassword(password);

  const localUser: LocalUser = {
    id: userId,
    full_name: fullName,
    email: normalizedEmail,
    created_at: now,
  };

  await saveUserLocally(localUser, passwordHash);

  // Mark user as needing sync (will be synced when online)
  const database = await getDatabase();
  await database.runAsync(
    `UPDATE users SET synced = 0 WHERE id = ?`,
    [userId]
  );

  const offlineToken = createOfflineToken(userId);
  const hybridSession: HybridAuthSession = {
    user: localUser,
    accessToken: offlineToken,
    tokenType: 'bearer',
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    isOffline: true,
    loggedInAt: now,
  };

  await saveSession(hybridSession);
  emitAuthChange(hybridSession);

  return { success: true, user: localUser };
}

async function createLocalSessionFromSupabaseUser(
  supabaseUser: User,
  password: string
): Promise<{ success: boolean; error?: string; user?: LocalUser }> {
  const localUser = convertToLocalUser(supabaseUser);
  const passwordHash = await hashPassword(password);

  await saveUserLocally(localUser, passwordHash);

  const hybridSession: HybridAuthSession = {
    user: localUser,
    accessToken: createOfflineToken(localUser.id),
    tokenType: 'bearer',
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    isOffline: true,
    loggedInAt: nowISO(),
  };

  await saveSession(hybridSession);
  emitAuthChange(hybridSession);

  return { success: true, user: localUser };
}

// ============================================================================
// PUBLIC API
// ============================================================================

/**
 * Sign up with email and password
 * - Online: Creates account in Supabase
 * - Also saves locally for offline access
 */
export async function hybridSignUp(
  email: string,
  password: string,
  fullName: string
): Promise<{ success: boolean; error?: string; user?: LocalUser }> {
  const normalizedEmail = email.toLowerCase().trim();

  // Always try Supabase first if online
  if (isOnline()) {
    try {
      const { user, session, error } = await supabaseSignUp(normalizedEmail, password, fullName);

      if (error) {
        if (shouldFallbackToLocalSignup(error.message)) {
          console.log('[HybridAuth] Supabase signup failed, creating local account fallback:', error.message);
          return createOfflineAccount(normalizedEmail, password, fullName);
        }
        return { success: false, error: normalizeAuthErrorMessage(error.message, 'signup') };
      }

      if (user && session) {
        const localUser = convertToLocalUser(user);
        const passwordHash = await hashPassword(password);

        const existingLocalUser = await getLocalUser(normalizedEmail);
        if (existingLocalUser?.id && existingLocalUser.id !== localUser.id) {
          await migrateLocalUserData(existingLocalUser.id, localUser.id);
        }

        // Save locally for offline access
        await saveUserLocally(localUser, passwordHash);

        // Create and save session
        const hybridSession: HybridAuthSession = {
          user: localUser,
          accessToken: session.access_token,
          tokenType: 'bearer',
          expiresAt: session.expires_at ? session.expires_at * 1000 : Date.now() + 7 * 24 * 60 * 60 * 1000,
          isOffline: false,
          loggedInAt: nowISO(),
        };

        await saveSession(hybridSession);
        emitAuthChange(hybridSession);

        return { success: true, user: localUser };
      }

      // Email confirmation required
      if (user && !session) {
        const identities = (user as { identities?: unknown[] }).identities;
        if (Array.isArray(identities) && identities.length === 0) {
          return { success: false, error: 'This email is already registered. Please log in.' };
        }

        console.log('[HybridAuth] Supabase signup created user without session, continuing in local mode until confirmation');
        return createLocalSessionFromSupabaseUser(user, password);
      }

      return { success: false, error: 'Signup failed. Please try again.' };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Signup failed';
      if (shouldFallbackToLocalSignup(message)) {
        console.log('[HybridAuth] Supabase signup exception, creating local account fallback:', message);
        return createOfflineAccount(normalizedEmail, password, fullName);
      }
      return { success: false, error: normalizeAuthErrorMessage(message, 'signup') };
    }
  }

  // Offline signup - create local account
  try {
    return createOfflineAccount(normalizedEmail, password, fullName);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Offline signup failed';
    return { success: false, error: message };
  }
}

/**
 * Forgot password flow via Supabase email link.
 */
export async function hybridResetPassword(
  email: string
): Promise<{ success: boolean; error?: string }> {
  const normalizedEmail = email.toLowerCase().trim();

  if (!normalizedEmail) {
    return { success: false, error: 'Please enter your email.' };
  }

  if (!isOnline()) {
    return { success: false, error: 'Internet connection is required to reset password.' };
  }

  const { error } = await supabaseResetPassword(normalizedEmail);
  if (error) {
    return { success: false, error: normalizeAuthErrorMessage(error.message, 'reset') };
  }

  return { success: true };
}

/**
 * Sign in with email and password
 * - Online: Authenticates with Supabase
 * - Offline: Authenticates with local SQLite
 */
export async function hybridSignIn(
  email: string,
  password: string
): Promise<{ success: boolean; error?: string; user?: LocalUser }> {
  const normalizedEmail = email.toLowerCase().trim();
  let onlineErrorMessage: string | null = null;

  // Try Supabase first if online
  if (isOnline()) {
    try {
      const { user, session, error } = await supabaseSignIn(normalizedEmail, password);

      if (error) {
        // If Supabase fails, try local auth as fallback
        onlineErrorMessage = normalizeAuthErrorMessage(error.message, 'signin');
        console.log('[HybridAuth] Supabase login failed, trying local auth:', error.message);
      } else if (user && session) {
        const localUser = convertToLocalUser(user);
        const passwordHash = await hashPassword(password);

        const existingSession = await getHybridSession();
        if (existingSession?.isOffline && existingSession.user.id !== localUser.id) {
          await migrateLocalUserData(existingSession.user.id, localUser.id);
        }

        const existingLocalUser = await getLocalUser(normalizedEmail);
        if (existingLocalUser?.id && existingLocalUser.id !== localUser.id) {
          await migrateLocalUserData(existingLocalUser.id, localUser.id);
        }

        // Update local user data
        await saveUserLocally(localUser, passwordHash);

        const hybridSession: HybridAuthSession = {
          user: localUser,
          accessToken: session.access_token,
          tokenType: 'bearer',
          expiresAt: session.expires_at ? session.expires_at * 1000 : Date.now() + 7 * 24 * 60 * 60 * 1000,
          isOffline: false,
          loggedInAt: nowISO(),
        };

        await saveSession(hybridSession);
        emitAuthChange(hybridSession);

        return { success: true, user: localUser };
      }
    } catch (err) {
      onlineErrorMessage = normalizeAuthErrorMessage(
        err instanceof Error ? err.message : 'Login failed',
        'signin'
      );
      console.log('[HybridAuth] Supabase error, trying local auth:', err);
    }
  }

  // Offline or Supabase failed - try local auth
  try {
    const localUser = await getLocalUser(normalizedEmail);
    if (!localUser) {
      if (onlineErrorMessage) {
        return { success: false, error: onlineErrorMessage };
      }
      return { success: false, error: 'No account found with this email.' };
    }

    // Verify password
    const storedHash = await AsyncStorage.getItem(
      `lifelog360.user.hash.${normalizedEmail}`
    );

    if (!storedHash) {
      if (onlineErrorMessage) {
        return { success: false, error: onlineErrorMessage };
      }
      return { success: false, error: 'Please login online first to enable offline access.' };
    }

    const inputHash = await hashPassword(password);
    if (inputHash !== storedHash) {
      return { success: false, error: 'Invalid password.' };
    }

    // Create offline session
    const offlineToken = createOfflineToken(localUser.id);
    const hybridSession: HybridAuthSession = {
      user: localUser,
      accessToken: offlineToken,
      tokenType: 'bearer',
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
      isOffline: true,
      loggedInAt: nowISO(),
    };

    await saveSession(hybridSession);
    emitAuthChange(hybridSession);

    return { success: true, user: localUser };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Login failed';
    return { success: false, error: message };
  }
}

/**
 * Sign out
 */
export async function hybridSignOut(): Promise<void> {
  // Sign out from Supabase if online
  if (isOnline()) {
    try {
      await supabaseSignOut();
    } catch {
      // Ignore Supabase sign out errors
    }
  }

  // Clear local session
  await clearSession();
  emitAuthChange(null);

  console.log('[HybridAuth] Signed out');
}

/**
 * Get current session
 */
export async function getHybridSession(): Promise<HybridAuthSession | null> {
  if (currentSession) {
    return currentSession;
  }

  const session = await loadSession();
  if (session) {
    currentSession = session;
  }

  return session;
}

/**
 * Get current user
 */
export async function getHybridUser(): Promise<LocalUser | null> {
  const session = await getHybridSession();
  return session?.user ?? null;
}

/**
 * Check if user is authenticated
 */
export async function isAuthenticated(): Promise<boolean> {
  const session = await getHybridSession();
  return !!session;
}

/**
 * Subscribe to auth state changes
 */
export function onHybridAuthStateChange(
  callback: (session: HybridAuthSession | null) => void
): () => void {
  authListeners.add(callback);
  
  // Immediately call with current session
  getHybridSession().then((session) => {
    callback(session);
  });

  return () => {
    authListeners.delete(callback);
  };
}

/**
 * Initialize the hybrid auth system
 * Sets up listeners for online/offline transitions
 */
export function initHybridAuth(): () => void {
  // Listen for network changes
  const unsubscribeNetwork = addNetworkListener(async (status) => {
    if (status.isConnected && currentSession?.isOffline) {
      // We're back online with an offline session
      // Try to sync with Supabase
      console.log('[HybridAuth] Back online, attempting to upgrade session');
      
      // For now, just log - full session upgrade would require password
      // User can manually re-login for full Supabase features
    }
  });

  // Listen for Supabase auth changes
  const unsubscribeSupabase = onAuthStateChange(async (event, session) => {
    if (event === 'SIGNED_OUT') {
      await clearSession();
      emitAuthChange(null);
    } else if (event === 'TOKEN_REFRESHED' && session?.user) {
      // Update local session with new token
      const existingSession = await getHybridSession();
      if (existingSession && !existingSession.isOffline) {
        const updatedSession: HybridAuthSession = {
          ...existingSession,
          accessToken: session.access_token,
          expiresAt: session.expires_at ? session.expires_at * 1000 : existingSession.expiresAt,
        };
        await saveSession(updatedSession);
        emitAuthChange(updatedSession);
      }
    }
  });

  // Load initial session
  getHybridSession().then((session) => {
    if (session) {
      emitAuthChange(session);
    }
  });

  return () => {
    unsubscribeNetwork();
    unsubscribeSupabase();
  };
}

/**
 * Get authorization header for API requests
 */
export function getAuthorizationHeader(): Record<string, string> {
  if (!currentSession?.accessToken) {
    return {};
  }

  return {
    Authorization: `Bearer ${currentSession.accessToken}`,
  };
}
