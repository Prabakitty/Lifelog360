import React, { useState } from 'react';
import { View, Alert } from 'react-native';
import { useDispatch } from 'react-redux';
import { createDailyLog } from '../state/dailyLogsThunks';
import DailyLogEditor from '../components/DailyLogEditor';
import { useNavigation } from '@react-navigation/native';

const DailyLogsCreateScreen = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const [logData, setLogData] = useState({
    title: '',
    description: '',
    mood: '',
    tags: [],
    images: [],
  });

  const handleSave = async () => {
    try {
      await dispatch(createDailyLog(logData));
      Alert.alert('Success', 'Daily log created successfully!');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', 'Failed to create daily log. Please try again.');
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <DailyLogEditor
        logData={logData}
        setLogData={setLogData}
        onSave={handleSave}
      />
    </View>
  );
};

export default DailyLogsCreateScreen;