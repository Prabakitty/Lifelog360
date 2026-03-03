import { combineReducers } from 'redux';
import dailyLogsReducer from '../features/dailyLogs/state/dailyLogsSlice';

const rootReducer = combineReducers({
  dailyLogs: dailyLogsReducer,
});

export default rootReducer;