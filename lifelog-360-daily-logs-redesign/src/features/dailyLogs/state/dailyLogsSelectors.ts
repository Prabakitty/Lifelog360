import { createSelector } from '@reduxjs/toolkit';
import { RootState } from '../../../store';

export const selectDailyLogs = (state: RootState) => state.dailyLogs.logs;

export const selectDailyLogById = (logId: string) =>
  createSelector(selectDailyLogs, (logs) => logs.find(log => log.id === logId));

export const selectFilteredDailyLogs = (moodFilter: string) =>
  createSelector(selectDailyLogs, (logs) => 
    moodFilter ? logs.filter(log => log.mood === moodFilter) : logs
  );

export const selectDailyLogsCount = createSelector(
  selectDailyLogs,
  (logs) => logs.length
);