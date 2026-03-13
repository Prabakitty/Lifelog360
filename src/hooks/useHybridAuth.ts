/**
 * Hybrid Auth Hook for LifeLog360
 * Provides authentication state and functions for components
 */

import { useCallback, useEffect, useState } from 'react';
import type { LocalUser } from '../database/types';
import {
    hybridSignIn,
    hybridSignOut,
    hybridSignUp,
    onHybridAuthStateChange,
    type HybridAuthSession
} from '../services/hybridAuthService';

interface UseHybridAuthReturn {
  /** Current user */
  user: LocalUser | null;
  /** Current session */
  session: HybridAuthSession | null;
  /** Whether auth is loading */
  loading: boolean;
  /** Whether user is authenticated */
  isAuthenticated: boolean;
  /** Whether session is offline-only */
  isOffline: boolean;
  /** Sign up function */
  signUp: (email: string, password: string, fullName: string) => Promise<{ success: boolean; error?: string }>;
  /** Sign in function */
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  /** Sign out function */
  signOut: () => Promise<void>;
}

/**
 * Hook for managing hybrid authentication
 */
export function useHybridAuth(): UseHybridAuthReturn {
  const [session, setSession] = useState<HybridAuthSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load initial session and subscribe to changes
    const unsubscribe = onHybridAuthStateChange((newSession) => {
      setSession(newSession);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signUp = useCallback(async (
    email: string,
    password: string,
    fullName: string
  ): Promise<{ success: boolean; error?: string }> => {
    setLoading(true);
    try {
      const result = await hybridSignUp(email, password, fullName);
      return result;
    } finally {
      setLoading(false);
    }
  }, []);

  const signIn = useCallback(async (
    email: string,
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    setLoading(true);
    try {
      const result = await hybridSignIn(email, password);
      return result;
    } finally {
      setLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setLoading(true);
    try {
      await hybridSignOut();
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    user: session?.user ?? null,
    session,
    loading,
    isAuthenticated: !!session?.user,
    isOffline: session?.isOffline ?? false,
    signUp,
    signIn,
    signOut,
  };
}

/**
 * Hook to get current user ID
 */
export function useUserId(): string | null {
  const { user } = useHybridAuth();
  return user?.id ?? null;
}
