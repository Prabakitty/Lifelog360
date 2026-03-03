import { format, parseISO, isToday, isTomorrow, isYesterday } from 'date-fns';

export const formatDate = (dateString: string, dateFormat: string = 'MMMM d, yyyy'): string => {
    const date = parseISO(dateString);
    return format(date, dateFormat);
};

export const isDateToday = (dateString: string): boolean => {
    const date = parseISO(dateString);
    return isToday(date);
};

export const isDateTomorrow = (dateString: string): boolean => {
    const date = parseISO(dateString);
    return isTomorrow(date);
};

export const isDateYesterday = (dateString: string): boolean => {
    const date = parseISO(dateString);
    return isYesterday(date);
};