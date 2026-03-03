import { configureStore } from '@reduxjs/toolkit';

import dailyLogsReducer from './daily-logs-slice';

export const store = configureStore({
  reducer: {
    dailyLogs: dailyLogsReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['dailyLogs/createDailyLog/pending', 'dailyLogs/updateDailyLog/pending'],
      },
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
