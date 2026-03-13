import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';

import { getApiBaseUrl } from '@/constants/api';
import { getAuthorizationHeader } from '@/lib/backend-auth';

export type LogImage = {
  uri: string;
  size_bytes?: number;
};

export type DailyLog = {
  id: string;
  user_id: string;
  title: string;
  content: string;
  timestamp: number;
  created_at: string;
  images: LogImage[];
  mood_emoji: string | null;
  tags: string[];
  is_premium: boolean;
  pinned: boolean;
  is_locked: boolean;
};

export type DailyLogInput = {
  user_id: string;
  title?: string;
  content: string;
  images?: LogImage[];
  mood_emoji?: string | null;
  tags?: string[];
  is_premium?: boolean;
  pinned?: boolean;
  is_locked?: boolean;
};

export type DailyLogView = 'timeline' | 'calendar' | 'stories';

type DailyLogsState = {
  logs: DailyLog[];
  status: 'idle' | 'loading' | 'saving' | 'failed';
  error: string | null;
  activeView: DailyLogView;
  searchQuery: string;
  filterMode: 'all' | 'day' | 'week' | 'month' | 'year';
};

const initialState: DailyLogsState = {
  logs: [],
  status: 'idle',
  error: null,
  activeView: 'timeline',
  searchQuery: '',
  filterMode: 'all',
};

const API_BASE_URL = getApiBaseUrl();

function sortLogs(logs: DailyLog[]): DailyLog[] {
  return [...logs].sort((a, b) => {
    if (a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1;
    }
    return b.timestamp - a.timestamp;
  });
}

export const fetchDailyLogs = createAsyncThunk<DailyLog[], string>(
  'dailyLogs/fetch',
  async (_userId, { rejectWithValue }) => {
    try {
      const authHeader = await getAuthorizationHeader();
      if (!authHeader) {
        throw new Error('No auth token found. Please login again.');
      }

      const response = await fetch(
        `${API_BASE_URL}/daily-notes`,
        {
          headers: {
            Authorization: authHeader,
          },
        },
      );
      if (!response.ok) {
        throw new Error(`Failed to load daily notes (${response.status})`);
      }

      const payload: { data: DailyLog[] } = await response.json();
      return sortLogs(
        payload.data.map((log) => ({
          ...log,
          title: log.title ?? '',
          images: log.images ?? [],
          tags: log.tags ?? [],
          mood_emoji: log.mood_emoji ?? null,
          pinned: Boolean(log.pinned),
          is_locked: Boolean(log.is_locked),
          is_premium: Boolean(log.is_premium),
        })),
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch logs';
      return rejectWithValue(message);
    }
  },
);

export const createDailyLog = createAsyncThunk<DailyLog, DailyLogInput>(
  'dailyLogs/create',
  async (input, { rejectWithValue }) => {
    try {
      const authHeader = await getAuthorizationHeader();
      if (!authHeader) {
        throw new Error('No auth token found. Please login again.');
      }

      const response = await fetch(`${API_BASE_URL}/daily-notes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`Failed to create log (${response.status}): ${text}`);
      }

      const payload: { data: DailyLog } = await response.json();
      return payload.data;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create log';
      return rejectWithValue(message);
    }
  },
);

export const updateDailyLog = createAsyncThunk<
  DailyLog,
  { id: string; input: DailyLogInput }
>('dailyLogs/update', async ({ id, input }, { rejectWithValue }) => {
  try {
    const authHeader = await getAuthorizationHeader();
    if (!authHeader) {
      throw new Error('No auth token found. Please login again.');
    }

    const response = await fetch(`${API_BASE_URL}/daily-notes/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Failed to update log (${response.status}): ${text}`);
    }

    const payload: { data: DailyLog } = await response.json();
    return payload.data;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update log';
    return rejectWithValue(message);
  }
});

export const deleteDailyLog = createAsyncThunk<string, string>(
  'dailyLogs/delete',
  async (id, { rejectWithValue }) => {
    try {
      const authHeader = await getAuthorizationHeader();
      if (!authHeader) {
        throw new Error('No auth token found. Please login again.');
      }

      const response = await fetch(`${API_BASE_URL}/daily-notes/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: authHeader,
        },
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`Failed to delete log (${response.status}): ${text}`);
      }

      return id;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete log';
      return rejectWithValue(message);
    }
  },
);

const dailyLogsSlice = createSlice({
  name: 'dailyLogs',
  initialState,
  reducers: {
    setView(state, action: PayloadAction<DailyLogView>) {
      state.activeView = action.payload;
    },
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
    },
    setFilterMode(
      state,
      action: PayloadAction<'all' | 'day' | 'week' | 'month' | 'year'>,
    ) {
      state.filterMode = action.payload;
    },
    upsertLogLocally(state, action: PayloadAction<DailyLog>) {
      const index = state.logs.findIndex((log) => log.id === action.payload.id);
      if (index >= 0) {
        state.logs[index] = action.payload;
      } else {
        state.logs.unshift(action.payload);
      }
      state.logs = sortLogs(state.logs);
    },
    restoreDeletedLog(state, action: PayloadAction<DailyLog>) {
      state.logs.unshift(action.payload);
      state.logs = sortLogs(state.logs);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDailyLogs.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchDailyLogs.fulfilled, (state, action) => {
        state.status = 'idle';
        state.logs = sortLogs(action.payload);
      })
      .addCase(fetchDailyLogs.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) ?? 'Failed to fetch daily logs';
      })
      .addCase(createDailyLog.pending, (state) => {
        state.status = 'saving';
      })
      .addCase(createDailyLog.fulfilled, (state, action) => {
        state.status = 'idle';
        state.logs.unshift(action.payload);
        state.logs = sortLogs(state.logs);
      })
      .addCase(createDailyLog.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) ?? 'Failed to create log';
      })
      .addCase(updateDailyLog.pending, (state) => {
        state.status = 'saving';
      })
      .addCase(updateDailyLog.fulfilled, (state, action) => {
        state.status = 'idle';
        const index = state.logs.findIndex((log) => log.id === action.payload.id);
        if (index >= 0) {
          state.logs[index] = action.payload;
        }
        state.logs = sortLogs(state.logs);
      })
      .addCase(updateDailyLog.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) ?? 'Failed to update log';
      })
      .addCase(deleteDailyLog.pending, (state) => {
        state.status = 'saving';
      })
      .addCase(deleteDailyLog.fulfilled, (state, action) => {
        state.status = 'idle';
        state.logs = state.logs.filter((log) => log.id !== action.payload);
      })
      .addCase(deleteDailyLog.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) ?? 'Failed to delete log';
      });
  },
});

export const {
  setView,
  setSearchQuery,
  setFilterMode,
  restoreDeletedLog,
  upsertLogLocally,
} = dailyLogsSlice.actions;

export default dailyLogsSlice.reducer;
