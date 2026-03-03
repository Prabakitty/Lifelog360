import React from 'react';
import { FlatList, View, StyleSheet } from 'react-native';
import { useSelector } from 'react-redux';
import { selectDailyLogs } from '../state/dailyLogsSelectors';
import DailyLogCard from './DailyLogCard';
import DailyLogsEmpty from './DailyLogsEmpty';

const DailyLogsList = () => {
    const dailyLogs = useSelector(selectDailyLogs);

    const renderItem = ({ item }) => <DailyLogCard log={item} />;

    return (
        <View style={styles.container}>
            {dailyLogs.length === 0 ? (
                <DailyLogsEmpty />
            ) : (
                <FlatList
                    data={dailyLogs}
                    renderItem={renderItem}
                    keyExtractor={(item) => item.id.toString()}
                    contentContainerStyle={styles.list}
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
    },
    list: {
        paddingBottom: 16,
    },
});

export default DailyLogsList;