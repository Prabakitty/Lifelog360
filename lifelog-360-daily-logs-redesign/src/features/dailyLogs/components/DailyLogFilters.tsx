import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { setMoodFilter, setTagFilter } from '../state/dailyLogsSlice';
import { RootState } from '../../../store';

const DailyLogFilters = () => {
    const dispatch = useDispatch();
    const { moodFilter, tagFilter } = useSelector((state: RootState) => state.dailyLogs);

    const handleMoodChange = (mood: string) => {
        dispatch(setMoodFilter(mood));
    };

    const handleTagChange = (tag: string) => {
        dispatch(setTagFilter(tag));
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Filter Daily Logs</Text>
            <View style={styles.filters}>
                <Text style={styles.label}>Mood:</Text>
                {/* Replace with your mood filter UI component */}
                <Text onPress={() => handleMoodChange('happy')} style={styles.filterOption}>Happy</Text>
                <Text onPress={() => handleMoodChange('sad')} style={styles.filterOption}>Sad</Text>
                <Text onPress={() => handleMoodChange('neutral')} style={styles.filterOption}>Neutral</Text>
            </View>
            <View style={styles.filters}>
                <Text style={styles.label}>Tags:</Text>
                {/* Replace with your tag filter UI component */}
                <Text onPress={() => handleTagChange('work')} style={styles.filterOption}>Work</Text>
                <Text onPress={() => handleTagChange('personal')} style={styles.filterOption}>Personal</Text>
                <Text onPress={() => handleTagChange('fitness')} style={styles.filterOption}>Fitness</Text>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        padding: 16,
        backgroundColor: '#f9f9f9',
        borderRadius: 8,
        marginBottom: 16,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 12,
    },
    filters: {
        marginBottom: 12,
    },
    label: {
        fontSize: 16,
        marginBottom: 8,
    },
    filterOption: {
        fontSize: 14,
        color: '#007BFF',
        marginVertical: 4,
    },
});

export default DailyLogFilters;