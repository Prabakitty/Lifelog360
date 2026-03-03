import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import DailyLogsNavigator from './DailyLogsNavigator';
import OtherNavigator from './OtherNavigator'; // Placeholder for other navigators

const Stack = createStackNavigator();

const RootNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="DailyLogs" component={DailyLogsNavigator} />
        <Stack.Screen name="Other" component={OtherNavigator} /> {/* Add other screens as needed */}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default RootNavigator;