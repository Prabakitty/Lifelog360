import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchDailyLogs, addDailyLog, updateDailyLog, deleteDailyLog } from '../state/dailyLogsThunks';
import { selectDailyLogs } from '../state/dailyLogsSelectors';

const useDailyLogsSync = () => {
    const dispatch = useDispatch();
    const dailyLogs = useSelector(selectDailyLogs);

    useEffect(() => {
        dispatch(fetchDailyLogs());
    }, [dispatch]);

    const createDailyLog = (logData) => {
        dispatch(addDailyLog(logData));
    };

    const editDailyLog = (logId, updatedData) => {
        dispatch(updateDailyLog({ logId, updatedData }));
    };

    const removeDailyLog = (logId) => {
        dispatch(deleteDailyLog(logId));
    };

    return {
        dailyLogs,
        createDailyLog,
        editDailyLog,
        removeDailyLog,
    };
};

export default useDailyLogsSync;