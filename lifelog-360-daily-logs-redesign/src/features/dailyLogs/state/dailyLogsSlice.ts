import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { DailyLog } from '../types/dailyLog.types';
import { fetchDailyLogs, addDailyLog, updateDailyLog, deleteDailyLog } from '../services/dailyLogsRepository';

interface DailyLogsState {
  logs: DailyLog[];
  loading: boolean;
  error: string | null;
}

const initialState: DailyLogsState = {
  logs: [],
  loading: false,
  error: null,
};

export const fetchLogs = createAsyncThunk('dailyLogs/fetchLogs', async () => {
  const response = await fetchDailyLogs();
  return response;
});

export const createLog = createAsyncThunk('dailyLogs/createLog', async (log: DailyLog) => {
  const response = await addDailyLog(log);
  return response;
});

export const editLog = createAsyncThunk('dailyLogs/editLog', async (log: DailyLog) => {
  const response = await updateDailyLog(log);
  return response;
});

export const removeLog = createAsyncThunk('dailyLogs/removeLog', async (id: string) => {
  await deleteDailyLog(id);
  return id;
});

const dailyLogsSlice = createSlice({
  name: 'dailyLogs',
  initialState,
  reducers: {
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLogs.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchLogs.fulfilled, (state, action) => {
        state.loading = false;
        state.logs = action.payload;
      })
      .addCase(fetchLogs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch logs';
      })
      .addCase(createLog.fulfilled, (state, action) => {
        state.logs.push(action.payload);
      })
      .addCase(editLog.fulfilled, (state, action) => {
        const index = state.logs.findIndex(log => log.id === action.payload.id);
        if (index !== -1) {
          state.logs[index] = action.payload;
        }
      })
      .addCase(removeLog.fulfilled, (state, action) => {
        state.logs = state.logs.filter(log => log.id !== action.payload);
      });
  },
});

export const { clearError } = dailyLogsSlice.actions;

export default dailyLogsSlice.reducer;