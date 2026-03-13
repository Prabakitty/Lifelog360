/**
 * Authentication Context for LifeLog360
 * Uses Supabase Auth with local SQLite user caching
 */

import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
} from 'react';
import { clearAllData, getDatabase } from '../database/sqlite';
import type { LocalUser } from '../database/types';
import { isOnline } from '../services/networkService';
import {
    getCurrentSession,
    getCurrentUser,
    onAuthStateChange,
    signIn as supabaseSignIn,
    signOut as supabaseSignOut,
    signUp as supabaseSignUp,
    type Session,
    type User
} from '../services/supabase';
import { pullFromSupabase } from '../services/syncService';

interface AuthContextType {
  /** Current user */
  user: LocalUser | null;
  /** Current session */
  session: Session | null;
  /** Loading state */
  loading: boolean;
  /** Error message */
  error: string | null;
  /** Sign up with email and password */
  signUp: (email: string, password: string, fullName: string) => Promise<boolean>;
  /** Sign in with email and password */
  signIn: (email: string, password: string) => Promise<boolean>;
  /** Sign out */
  signOut: () => Promise<void>;
  /** Check if user is authenticated */
  isAuthenticated: boolean;
  /** Clear error */
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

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
 * Save user to local SQLite database
 */
async function saveUserLocally(user: LocalUser): Promise<void> {
  const database = await getDatabase();
  
  await database.runAsync(
    `INSERT OR REPLACE INTO users (id, full_name, email, created_at, synced)
     VALUES (?, ?, ?, ?, 1)`,
    [user.id, user.full_name, user.email, user.created_at]
  );
  
  console.log('[Auth] User saved locally:', user.email);
}

/**
 * Get user from local SQLite database
 */
async function getLocalUser(userId: string): Promise<LocalUser | null> {
  const database = await getDatabase();
  
  const user = await database.getFirstAsync<LocalUser>(
    `SELECT * FROM users WHERE id = ?`,
    [userId]
  );
  
  return user;
}

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<LocalUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Handle auth state changes
   */
  const handleAuthStateChange = useCallback(async (supabaseUser: User | null, newSession: Session | null) => {
    if (supabaseUser) {
      const localUser = convertToLocalUser(supabaseUser);
      
      // Save user locally
      await saveUserLocally(localUser);
      
      setUser(localUser);
      setSession(newSession);
      
      // Pull data from cloud if online
      if (isOnline()) {
        try {
          await pullFromSupabase(localUser.id);
        } catch (err) {
          console.error('[Auth] Failed to pull from cloud:', err);
        }
      }
    } else {
      setUser(null);
      setSession(null);
    }
  }, []);

  /**
   * Initialize auth state
   */
  useEffect(() => {
    const initialize = async () => {
      try {
        // Check for existing session
        const currentSession = await getCurrentSession();
        const currentUser = await getCurrentUser();
        
        if (currentUser && currentSession) {
          await handleAuthStateChange(currentUser, currentSession);
        } else {
          // Try to load from local storage
          // (Supabase will restore session from AsyncStorage automatically)
        }
      } catch (err) {
        console.error('[Auth] Init error:', err);
      } finally {
        setLoading(false);
      }
    };

    initialize();

    // Listen to auth state changes
    const unsubscribe = onAuthStateChange(async (event, newSession) => {
      console.log('[Auth] State change:', event);
      
      if (event === 'SIGNED_IN' && newSession?.user) {
        await handleAuthStateChange(newSession.user, newSession);
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
        setSession(null);
      } else if (event === 'TOKEN_REFRESHED' && newSession?.user) {
        await handleAuthStateChange(newSession.user, newSession);
      }
    });

    return unsubscribe;
  }, [handleAuthStateChange]);

  /**
   * Sign up
   */
  const signUp = useCallback(async (
    email: string,
    password: string,
    fullName: string
  ): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      const { user: newUser, session: newSession, error: signUpError } = await supabaseSignUp(
        email,
        password,
        fullName
      );

      if (signUpError) {
        setError(signUpError.message);
        return false;
      }

      if (newUser) {
        await handleAuthStateChange(newUser, newSession);
        return true;
      }

      // Email confirmation required
      setError('Please check your email to confirm your account.');
      return false;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign up failed';
      setError(message);
      return false;
    } finally {
      setLoading(false);
    }
  }, [handleAuthStateChange]);

  /**
   * Sign in
   */
  const signIn = useCallback(async (
    email: string,
    password: string
  ): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      const { user: signedInUser, session: newSession, error: signInError } = await supabaseSignIn(
        email,
        password
      );

      if (signInError) {
        setError(signInError.message);
        return false;
      }

      if (signedInUser) {
        await handleAuthStateChange(signedInUser, newSession);
        return true;
      }

      setError('Sign in failed. Please try again.');
      return false;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign in failed';
      setError(message);
      return false;
    } finally {
      setLoading(false);
    }
  }, [handleAuthStateChange]);

  /**
   * Sign out
   */
  const handleSignOut = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Sign out from Supabase
      await supabaseSignOut();

      // Clear local data
      await clearAllData();

      setUser(null);
      setSession(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign out failed';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Clear error
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const value: AuthContextType = {
    user,
    session,
    loading,
    error,
    signUp,
    signIn,
    signOut: handleSignOut,
    isAuthenticated: !!user,
    clearError,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook to access auth context
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
}

/**
 * Hook to get current user ID
 */
export function useUserId(): string | null {
  const { user } = useAuth();
  return user?.id ?? null;
}

/**
 * Hook to require authentication
 */
export function useRequireAuth(): LocalUser {
  const { user, isAuthenticated } = useAuth();
  
  if (!isAuthenticated || !user) {
    throw new Error('User must be authenticated');
  }
  
  return user;
}
