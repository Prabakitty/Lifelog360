import { useColorScheme as useRNColorScheme } from 'react-native';

import { useThemePreference } from './theme-preference';

export function useColorScheme() {
	const systemScheme = useRNColorScheme() ?? 'light';
	const { themeMode, isLoaded } = useThemePreference();

	if (!isLoaded || themeMode === 'system') {
		return systemScheme;
	}

	return themeMode;
}
