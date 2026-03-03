// Type check verification for Redux store
import { store } from './index';

const state = store.getState();

// This should NOT error if types are correct
const logs = state.dailyLogs.logs;
const status = state.dailyLogs.status;
const activeView = state.dailyLogs.activeView;

export {};
