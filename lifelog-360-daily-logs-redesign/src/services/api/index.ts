import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '@env';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const fetchDailyLogs = async () => {
    const { data, error } = await supabase
        .from('daily_logs')
        .select('*');

    if (error) throw new Error(error.message);
    return data;
};

export const createDailyLog = async (log) => {
    const { data, error } = await supabase
        .from('daily_logs')
        .insert([log]);

    if (error) throw new Error(error.message);
    return data;
};

export const updateDailyLog = async (id, log) => {
    const { data, error } = await supabase
        .from('daily_logs')
        .update(log)
        .match({ id });

    if (error) throw new Error(error.message);
    return data;
};

export const deleteDailyLog = async (id) => {
    const { data, error } = await supabase
        .from('daily_logs')
        .delete()
        .match({ id });

    if (error) throw new Error(error.message);
    return data;
};