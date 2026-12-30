import AsyncStorage from '@react-native-async-storage/async-storage';
import { createStore } from './createStore';

export type ThemePreference = 'light' | 'dark' | 'system';

const KEY = 'reader.theme';
const store = createStore<ThemePreference>('system');

export const useThemePreference = store.use;

export async function loadThemePreference() {
  const saved = await AsyncStorage.getItem(KEY).catch(() => null);
  if (saved === 'light' || saved === 'dark' || saved === 'system') store.set(saved);
}

export function setThemePreference(value: ThemePreference) {
  store.set(value);
  AsyncStorage.setItem(KEY, value).catch((err) => console.warn('Could not save the theme', err));
}
