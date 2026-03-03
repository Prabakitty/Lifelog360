import { createAsyncThunk } from '@reduxjs/toolkit';
import { DailyLog } from '../types/dailyLog.types';
import { dailyLogsRepository } from '../services/dailyLogsRepository';

export const fetchDailyLogs = createAsyncThunk<DailyLog[], void>(
  'dailyLogs/fetchDailyLogs',
  async () => {
    const logs = await dailyLogsRepository.getAll();
    return logs;
  }
);

export const createDailyLog = createAsyncThunk<DailyLog, Partial<DailyLog>>(
  'dailyLogs/createDailyLog',
  async (logData) => {
    const newLog = await dailyLogsRepository.create(logData);
    return newLog;
  }
);

export const updateDailyLog = createAsyncThunk<DailyLog, DailyLog>(
  'dailyLogs/updateDailyLog',
  async (logData) => {
    const updatedLog = await dailyLogsRepository.update(logData);
    return updatedLog;
  }
);

export const deleteDailyLog = createAsyncThunk<string, string>(
  'dailyLogs/deleteDailyLog',
  async (logId) => {
    await dailyLogsRepository.delete(logId);
    return logId;
  }
);