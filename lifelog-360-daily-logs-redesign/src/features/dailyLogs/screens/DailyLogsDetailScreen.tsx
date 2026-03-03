import React, { useEffect } from 'react';
import { View, Text, Button, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRoute } from '@react-navigation/native';
import { fetchDailyLog, deleteDailyLog } from '../state/dailyLogsThunks';
import { selectDailyLog } from '../state/dailyLogsSelectors';
import { DailyLog } from '../types/dailyLog.types';

const DailyLogsDetailScreen = () => {
    const dispatch = useDispatch();
    const route = useRoute();
    const logId = route.params?.id;
    const dailyLog: DailyLog | null = useSelector(state => selectDailyLog(state, logId));

    useEffect(() => {
        if (logId) {
            dispatch(fetchDailyLog(logId));
        }
    }, [dispatch, logId]);

    const handleDelete = () => {
        if (logId) {
            dispatch(deleteDailyLog(logId));
        }
    };

    if (!dailyLog) {
        return (
            <View style={styles.container}>
                <Text>Loading...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>{dailyLog.title}</Text>
            <Text style={styles.description}>{dailyLog.description}</Text>
            <Text style={styles.mood}>Mood: {dailyLog.mood}</Text>
            <Button title="Edit" onPress={() => {/* Navigate to edit screen */}} />
            <Button title="Delete" onPress={handleDelete} color="red" />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
        backgroundColor: '#fff',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    description: {
        fontSize: 16,
        marginVertical: 8,
    },
    mood: {
        fontSize: 16,
        fontStyle: 'italic',
    },
});

export default DailyLogsDetailScreen;