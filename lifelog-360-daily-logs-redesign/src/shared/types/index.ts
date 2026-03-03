export type DailyLog = {
  id: string;
  title: string;
  description: string;
  mood: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
};

export type DailyLogState = {
  logs: DailyLog[];
  loading: boolean;
  error: string | null;
};

export type DailyLogFilters = {
  mood?: string;
  tags?: string[];
};

export type DailyLogContextType = {
  state: DailyLogState;
  addLog: (log: DailyLog) => void;
  updateLog: (log: DailyLog) => void;
  deleteLog: (id: string) => void;
  setFilters: (filters: DailyLogFilters) => void;
};