import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

export type ThemeMode = 'system' | 'light' | 'dark';

type ThemePreferenceContextValue = {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  isLoaded: boolean;
};

const STORAGE_KEY = 'lifelog360.theme.mode';
let memoryThemeMode: ThemeMode = 'system';

type ThemeStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};

let cachedStorage: ThemeStorage | null = null;

function getFallbackStorage(): ThemeStorage {
  if (cachedStorage) {
    return cachedStorage;
  }

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    cachedStorage = {
      getItem: async (key: string) => window.localStorage.getItem(key),
      setItem: async (key: string, value: string) => {
        window.localStorage.setItem(key, value);
      },
    };
    return cachedStorage;
  }

  cachedStorage = {
    getItem: async () => memoryThemeMode,
    setItem: async (_key: string, value: string) => {
      if (value === 'system' || value === 'light' || value === 'dark') {
        memoryThemeMode = value;
      }
    },
  };

  return cachedStorage;
}

const ThemePreferenceContext = createContext<ThemePreferenceContextValue>({
  themeMode: 'system',
  setThemeMode: () => undefined,
  isLoaded: false,
});

export function ThemePreferenceProvider({ children }: { children: React.ReactNode }) {
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const storage = getFallbackStorage();

    const loadThemeMode = async () => {
      try {
        const savedTheme = await storage.getItem(STORAGE_KEY);
        if (
          isMounted &&
          (savedTheme === 'system' || savedTheme === 'light' || savedTheme === 'dark')
        ) {
          setThemeModeState(savedTheme);
        }
      } finally {
        if (isMounted) {
          setIsLoaded(true);
        }
      }
    };

    loadThemeMode();

    return () => {
      isMounted = false;
    };
  }, []);

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
    getFallbackStorage().setItem(STORAGE_KEY, mode).catch(() => undefined);
  };

  const value = useMemo(
    () => ({
      themeMode,
      setThemeMode,
      isLoaded,
    }),
    [themeMode, isLoaded],
  );

  return <ThemePreferenceContext.Provider value={value}>{children}</ThemePreferenceContext.Provider>;
}

export function useThemePreference() {
  return useContext(ThemePreferenceContext);
}
