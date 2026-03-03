import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import DailyLogsHomeScreen from '../../features/dailyLogs/screens/DailyLogsHomeScreen';
import DailyLogsCreateScreen from '../../features/dailyLogs/screens/DailyLogsCreateScreen';
import DailyLogsDetailScreen from '../../features/dailyLogs/screens/DailyLogsDetailScreen';
import DailyLogsEditScreen from '../../features/dailyLogs/screens/DailyLogsEditScreen';
import { Ionicons } from '@expo/vector-icons';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const DailyLogsNavigator = () => {
  return (
    <Tab.Navigator>
      <Tab.Screen 
        name="Home" 
        component={DailyLogsHomeScreen} 
        options={{
          tabBarIcon: ({ color }) => <Ionicons name="home-outline" size={24} color={color} />,
        }} 
      />
      <Tab.Screen 
        name="Create" 
        component={DailyLogsCreateScreen} 
        options={{
          tabBarIcon: ({ color }) => <Ionicons name="add-circle-outline" size={24} color={color} />,
        }} 
      />
      <Tab.Screen 
        name="Details" 
        component={DailyLogsDetailScreen} 
        options={{
          tabBarIcon: ({ color }) => <Ionicons name="information-circle-outline" size={24} color={color} />,
        }} 
      />
      <Tab.Screen 
        name="Edit" 
        component={DailyLogsEditScreen} 
        options={{
          tabBarIcon: ({ color }) => <Ionicons name="create-outline" size={24} color={color} />,
        }} 
      />
    </Tab.Navigator>
  );
};

export default DailyLogsNavigator;