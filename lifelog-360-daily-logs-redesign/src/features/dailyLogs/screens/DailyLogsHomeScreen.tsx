import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import DailyLogsList from '../components/DailyLogsList';
import DailyLogFilters from '../components/DailyLogFilters';
import { fetchDailyLogs } from '../state/dailyLogsThunks';
import { selectDailyLogs } from '../state/dailyLogsSelectors';
import { Screen } from '../../../shared/components/Screen';
import { Loading } from '../../../shared/components/Loading';

const DailyLogsHomeScreen = () => {
    const dispatch = useDispatch();
    const dailyLogs = useSelector(selectDailyLogs);
    const isLoading = useSelector(state => state.dailyLogs.isLoading);

    useEffect(() => {
        dispatch(fetchDailyLogs());
    }, [dispatch]);

    return (
        <Screen>
            <View style={styles.container}>
                <DailyLogFilters />
                {isLoading ? <Loading /> : <DailyLogsList logs={dailyLogs} />}
            </View>
        </Screen>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
    },
});

export default DailyLogsHomeScreen;