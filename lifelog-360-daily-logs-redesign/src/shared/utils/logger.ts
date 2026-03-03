import { Platform } from 'react-native';

const logger = {
  log: (message: string) => {
    if (Platform.OS === 'web') {
      console.log(message);
    } else {
      // Use a more sophisticated logging mechanism for mobile
      // e.g., sending logs to a remote server or using a logging library
      console.log(message);
    }
  },
  
  error: (message: string) => {
    if (Platform.OS === 'web') {
      console.error(message);
    } else {
      // Handle error logging for mobile
      console.error(message);
    }
  },

  warn: (message: string) => {
    if (Platform.OS === 'web') {
      console.warn(message);
    } else {
      // Handle warning logging for mobile
      console.warn(message);
    }
  },

  info: (message: string) => {
    if (Platform.OS === 'web') {
      console.info(message);
    } else {
      // Handle info logging for mobile
      console.info(message);
    }
  },
};

export default logger;