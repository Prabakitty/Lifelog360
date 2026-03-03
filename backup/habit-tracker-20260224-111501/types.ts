// Habit Tracker Types
export interface Habit {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  icon: string;
  color: string;
  frequency_type: 'everyday' | 'specific_days';
  frequency_days: number[];
  reminder_time?: string;
  is_archived: boolean;
  created_at: string;
}

export interface HabitLog {
  id: string;
  habit_id: string;
  date: string;
  status: 'completed' | 'skipped' | 'frozen';
  notes?: string;
  created_at: string;
}

export interface UserGamification {
  user_id: string;
  total_xp: number;
  current_level: number;
  current_streak: number;
  best_streak: number;
  streak_freeze_inventory: number;
  updated_at: string;
}
