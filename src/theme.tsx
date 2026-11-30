import { createContext, useContext } from 'react';

export type ThemeMode = 'light' | 'dark';

export const ThemeContext = createContext<ThemeMode>('light');
export const useThemeMode = () => useContext(ThemeContext);
