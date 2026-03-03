import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { useDispatch } from 'react-redux';
import { Input } from '../../../shared/components/Input';
import { Button } from '../../../shared/components/Button';
import { addDailyLog, updateDailyLog } from '../state/dailyLogsThunks';
import { DailyLog } from '../types/dailyLog.types';

interface DailyLogEditorProps {
  visible: boolean;
  onClose: () => void;
  logToEdit?: DailyLog;
}

const DailyLogEditor: React.FC<DailyLogEditorProps> = ({ visible, onClose, logToEdit }) => {
  const dispatch = useDispatch();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [mood, setMood] = useState('');
  const [tags, setTags] = useState('');

  useEffect(() => {
    if (logToEdit) {
      setTitle(logToEdit.title);
      setDescription(logToEdit.description);
      setMood(logToEdit.mood);
      setTags(logToEdit.tags.join(', '));
    } else {
      setTitle('');
      setDescription('');
      setMood('');
      setTags('');
    }
  }, [logToEdit]);

  const handleSave = () => {
    const logData = {
      title,
      description,
      mood,
      tags: tags.split(',').map(tag => tag.trim()),
    };

    if (logToEdit) {
      dispatch(updateDailyLog({ id: logToEdit.id, data: logData }));
    } else {
      dispatch(addDailyLog(logData));
    }

    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.container}>
        <View style={styles.modalContent}>
          <Input
            label="Title"
            value={title}
            onChangeText={setTitle}
            placeholder="Enter log title"
          />
          <Input
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="Enter log description"
            multiline
          />
          <Input
            label="Mood"
            value={mood}
            onChangeText={setMood}
            placeholder="Enter your mood"
          />
          <Input
            label="Tags"
            value={tags}
            onChangeText={setTags}
            placeholder="Enter tags separated by commas"
          />
          <Button title="Save" onPress={handleSave} />
          <TouchableOpacity onPress={onClose}>
            <Button title="Cancel" />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '80%',
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    elevation: 5,
  },
});

export default DailyLogEditor;