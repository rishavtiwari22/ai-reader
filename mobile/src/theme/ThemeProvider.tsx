import * as SystemUI from 'expo-system-ui';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { useThemePreference } from '@/store/themePreference';
import { palettes, type Colors } from './tokens';

interface Theme {
  colors: Colors;
  isDark: boolean;
}

const ThemeContext = createContext<Theme>({ colors: palettes.light, isDark: false });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const preference = useThemePreference();
  const system = useColorScheme();
  const isDark = preference === 'dark' || (preference === 'system' && system === 'dark');
  const colors = isDark ? palettes.dark : palettes.light;

  // The window behind the screens, visible during transitions and when the keyboard opens.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
  }, [colors.background]);

  return <ThemeContext.Provider value={{ colors, isDark }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
