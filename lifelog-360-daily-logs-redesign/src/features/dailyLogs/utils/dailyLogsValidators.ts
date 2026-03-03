import { isEmpty, isLength } from 'lodash';

export const validateDailyLogTitle = (title: string): boolean => {
    return !isEmpty(title) && isLength(title, { min: 1, max: 100 });
};

export const validateDailyLogDescription = (description: string): boolean => {
    return isLength(description, { max: 500 });
};

export const validateDailyLogMood = (mood: string): boolean => {
    const validMoods = ['happy', 'sad', 'neutral', 'angry', 'excited', 'anxious'];
    return validMoods.includes(mood);
};

export const validateDailyLogTags = (tags: string[]): boolean => {
    return tags.length <= 5 && tags.every(tag => isLength(tag, { max: 20 }));
};