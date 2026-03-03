export interface DailyLog {
  id: string;
  title: string;
  description: string;
  mood: string;
  tags: string[];
  date: string; // ISO date string
  images?: string[]; // Optional array of image URLs
}

export interface DailyLogCreateInput {
  title: string;
  description: string;
  mood: string;
  tags: string[];
  date: string; // ISO date string
  images?: string[]; // Optional array of image URLs
}

export interface DailyLogUpdateInput {
  id: string;
  title?: string;
  description?: string;
  mood?: string;
  tags?: string[];
  date?: string; // ISO date string
  images?: string[]; // Optional array of image URLs
}