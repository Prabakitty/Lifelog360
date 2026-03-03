import { DailyLog } from '../types/dailyLog.types';
import { SupabaseDailyLog } from '../services/dailyLogsSupabase';

export const mapToSupabaseFormat = (dailyLog: DailyLog): SupabaseDailyLog => {
    return {
        id: dailyLog.id,
        title: dailyLog.title,
        description: dailyLog.description,
        mood: dailyLog.mood,
        tags: dailyLog.tags.join(','), // Assuming tags are stored as a comma-separated string
        created_at: dailyLog.createdAt.toISOString(),
        updated_at: dailyLog.updatedAt.toISOString(),
    };
};

export const mapFromSupabaseFormat = (supabaseLog: SupabaseDailyLog): DailyLog => {
    return {
        id: supabaseLog.id,
        title: supabaseLog.title,
        description: supabaseLog.description,
        mood: supabaseLog.mood,
        tags: supabaseLog.tags.split(','), // Assuming tags are stored as a comma-separated string
        createdAt: new Date(supabaseLog.created_at),
        updatedAt: new Date(supabaseLog.updated_at),
    };
};