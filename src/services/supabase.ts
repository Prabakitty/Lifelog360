/**
 * Supabase Client Configuration for LifeLog360
 * Cloud database and authentication
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, Session, SupabaseClient, User } from '@supabase/supabase-js';

// Supabase project configuration
const SUPABASE_URL = 'https://wqwsnshzqtggiaxqtfor.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indxd3Nuc2h6cXRnZ2lheHF0Zm9yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE0MzQyMzEsImV4cCI6MjA4NzAxMDIzMX0.9Co6KC9Plgqs_7QEGoofIjrK3O3LX-RfGEV4jFAO3XA';

// Create Supabase client with AsyncStorage for session persistence
export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false, // Not needed for React Native
  },
});

// Export types for convenience
export type { Session, User };

/**
 * Get current user from Supabase Auth
 */
export async function getCurrentUser(): Promise<User | null> {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

/**
 * Get current session from Supabase Auth
 */
export async function getCurrentSession(): Promise<Session | null> {
  const { data: { session } } = await supabase.auth.getSession();
  return session;
}

/**
 * Sign up with email and password
 */
export async function signUp(
  email: string,
  password: string,
  fullName: string
): Promise<{ user: User | null; session: Session | null; error: Error | null }> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
    },
  });

  if (error) {
    return { user: null, session: null, error };
  }

  return { user: data.user, session: data.session, error: null };
}

/**
 * Sign in with email and password
 */
export async function signIn(
  email: string,
  password: string
): Promise<{ user: User | null; session: Session | null; error: Error | null }> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { user: null, session: null, error };
  }

  return { user: data.user, session: data.session, error: null };
}

/**
 * Sign out
 */
export async function signOut(): Promise<{ error: Error | null }> {
  const { error } = await supabase.auth.signOut();
  return { error };
}

/**
 * Reset password
 */
export async function resetPassword(email: string): Promise<{ error: Error | null }> {
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  return { error };
}

/**
 * Listen to auth state changes
 */
export function onAuthStateChange(
  callback: (event: string, session: Session | null) => void
): () => void {
  const { data: { subscription } } = supabase.auth.onAuthStateChange(callback);
  return () => subscription.unsubscribe();
}

// Database table types for Supabase
export interface SupabaseHabit {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  color: string | null;
  icon: string | null;
  category: string | null;
  frequency_type: string;
  frequency_data: Record<string, unknown>;
  reminder_time: string | null;
  show_streaks: boolean;
  is_archived: boolean;
  created_at: string;
  updated_at?: string;
}

export interface SupabaseHabitLog {
  id: string;
  habit_id: string;
  completed_date: string;
  note: string | null;
  created_at: string;
}

export interface SupabaseHabitAchievement {
  id: string;
  habit_id: string;
  type: string;
  achieved_at: string;
  created_at: string;
}

export interface SupabaseDailyNote {
  id: string;
  user_id: string;
  title: string;
  content: string;
  timestamp: number;
  created_at: string;
  images: string[];
  mood_emoji: string | null;
  tags: string[];
  is_premium: boolean;
  pinned: boolean;
  is_locked: boolean;
}

export interface SupabaseSleepLog {
  id: string;
  user_id: string;
  hours: number;
  quality: string;
  notes: string;
  timestamp: number;
  created_at: string;
}

export interface SupabaseWaterLog {
  id: string;
  user_id: string;
  amount: number;
  drink_type: string;
  timestamp: number;
  created_at: string;
}

export interface SupabaseFinancialLog {
  id: string;
  user_id: string;
  transaction_type: string;
  amount: number;
  category: string;
  note: string;
  timestamp: number;
  created_at: string;
}

export interface SupabaseMoodLog {
  id: string;
  user_id: string;
  mood: string;
  emoji: string;
  note: string;
  timestamp: number;
  created_at: string;
}

export interface SupabaseStepsLog {
  id: string;
  user_id: string;
  log_date: string;
  total_steps: number;
  session_steps: number;
  goal_steps: number;
  distance_km: number;
  calories_kcal: number;
  source: string;
  created_at: string;
  updated_at: string;
}
