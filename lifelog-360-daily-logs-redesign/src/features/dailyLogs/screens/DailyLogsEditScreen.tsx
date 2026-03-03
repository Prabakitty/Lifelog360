import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRoute, useNavigation } from '@react-navigation/native';
import { View } from 'react-native';
import DailyLogEditor from '../components/DailyLogEditor';
import { fetchDailyLog, updateDailyLog } from '../state/dailyLogsThunks';
import { selectDailyLogById } from '../state/dailyLogsSelectors';
import { DailyLog } from '../types/dailyLog.types';

const DailyLogsEditScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const logId = route.params?.id;
  const dailyLog: DailyLog | null = useSelector(state => selectDailyLogById(state, logId));

  useEffect(() => {
    if (logId) {
      dispatch(fetchDailyLog(logId));
    }
  }, [logId, dispatch]);

  const handleSave = async (updatedLog: DailyLog) => {
    await dispatch(updateDailyLog(updatedLog));
    navigation.goBack();
  };

  if (!dailyLog) {
    return (
      <View>
        {/* Loading or error handling can be added here */}
      </View>
    );
  }

  return (
    <DailyLogEditor
      initialData={dailyLog}
      onSave={handleSave}
    />
  );
};

export default DailyLogsEditScreen;