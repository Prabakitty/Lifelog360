import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import { useTheme } from '../hooks/useTheme';

const Screen = ({ children }) => {
    const { colors } = useTheme();

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            {children}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
    },
});

export default Screen;