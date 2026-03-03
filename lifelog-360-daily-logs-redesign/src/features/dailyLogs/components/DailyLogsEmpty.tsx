import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Button } from '../../../shared/components/Button';

const DailyLogsEmpty = () => {
    return (
        <View style={styles.container}>
            <Text style={styles.message}>No daily logs available.</Text>
            <Button title="Create a Log" onPress={() => {/* Navigate to create log screen */}} />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    message: {
        fontSize: 18,
        marginBottom: 20,
        textAlign: 'center',
    },
});

export default DailyLogsEmpty;