import { supabase } from '../../../services/supabase/client';
import { DailyLog } from '../types/dailyLog.types';

export const fetchDailyLogs = async (): Promise<DailyLog[]> => {
    const { data, error } = await supabase
        .from('daily_logs')
        .select('*');

    if (error) {
        throw new Error(error.message);
    }

    return data as DailyLog[];
};

export const createDailyLog = async (log: DailyLog): Promise<DailyLog> => {
    const { data, error } = await supabase
        .from('daily_logs')
        .insert([log])
        .single();

    if (error) {
        throw new Error(error.message);
    }

    return data as DailyLog;
};

export const updateDailyLog = async (logId: string, log: Partial<DailyLog>): Promise<DailyLog> => {
    const { data, error } = await supabase
        .from('daily_logs')
        .update(log)
        .eq('id', logId)
        .single();

    if (error) {
        throw new Error(error.message);
    }

    return data as DailyLog;
};

export const deleteDailyLog = async (logId: string): Promise<void> => {
    const { error } = await supabase
        .from('daily_logs')
        .delete()
        .eq('id', logId);

    if (error) {
        throw new Error(error.message);
    }
};