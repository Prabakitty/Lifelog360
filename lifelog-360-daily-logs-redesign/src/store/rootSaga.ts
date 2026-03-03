import { all, fork } from 'redux-saga/effects';
import { watchDailyLogs } from '../features/dailyLogs/state/dailyLogsThunks';

export default function* rootSaga() {
  yield all([
    fork(watchDailyLogs),
  ]);
}