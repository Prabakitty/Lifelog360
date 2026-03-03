import { supabase } from '../../services/supabase/client';
import { DailyLog } from '../types/dailyLog.types';

const DAILY_LOGS_TABLE = 'daily_logs';

export const getDailyLogs = async (): Promise<DailyLog[]> => {
    const { data, error } = await supabase
        .from(DAILY_LOGS_TABLE)
        .select('*');

    if (error) {
        throw new Error(error.message);
    }

    return data as DailyLog[];
};

export const createDailyLog = async (log: DailyLog): Promise<DailyLog> => {
    const { data, error } = await supabase
        .from(DAILY_LOGS_TABLE)
        .insert([log])
        .single();

    if (error) {
        throw new Error(error.message);
    }

    return data as DailyLog;
};

export const updateDailyLog = async (logId: string, log: Partial<DailyLog>): Promise<DailyLog> => {
    const { data, error } = await supabase
        .from(DAILY_LOGS_TABLE)
        .update(log)
        .match({ id: logId })
        .single();

    if (error) {
        throw new Error(error.message);
    }

    return data as DailyLog;
};

export const deleteDailyLog = async (logId: string): Promise<void> => {
    const { error } = await supabase
        .from(DAILY_LOGS_TABLE)
        .delete()
        .match({ id: logId });

    if (error) {
        throw new Error(error.message);
    }
};