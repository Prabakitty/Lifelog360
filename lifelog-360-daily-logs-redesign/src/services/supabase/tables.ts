import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const tables = {
  dailyLogs: 'daily_logs',
  users: 'users',
  tags: 'tags',
  moods: 'moods',
};