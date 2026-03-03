import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchDailyLogs, addDailyLog, updateDailyLog, deleteDailyLog } from '../state/dailyLogsThunks';
import { selectDailyLogs, selectLoading, selectError } from '../state/dailyLogsSelectors';
import { DailyLog } from '../types/dailyLog.types';

const useDailyLogs = () => {
    const dispatch = useDispatch();
    const dailyLogs = useSelector(selectDailyLogs);
    const loading = useSelector(selectLoading);
    const error = useSelector(selectError);

    useEffect(() => {
        dispatch(fetchDailyLogs());
    }, [dispatch]);

    const createDailyLog = (log: DailyLog) => {
        dispatch(addDailyLog(log));
    };

    const editDailyLog = (log: DailyLog) => {
        dispatch(updateDailyLog(log));
    };

    const removeDailyLog = (id: string) => {
        dispatch(deleteDailyLog(id));
    };

    return {
        dailyLogs,
        loading,
        error,
        createDailyLog,
        editDailyLog,
        removeDailyLog,
    };
};

export default useDailyLogs;