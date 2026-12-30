import AsyncStorage from '@react-native-async-storage/async-storage';
import { createStore } from './createStore';

export type AutoAction = 'explain' | 'summary' | 'points' | 'none';

export interface Preferences {
  /** What the AI does by itself right after a page is scanned. */
  autoAction: AutoAction;
  /** Speak new answers aloud automatically. */
  autoRead: boolean;
}

export const AUTO_ACTIONS: Record<AutoAction, { label: string; prompt: string | null }> = {
  explain: { label: 'Explain simply', prompt: 'Explain this page in simple words' },
  summary: { label: 'Summarize', prompt: 'Summarize this page.' },
  points: { label: 'Key points', prompt: 'Give me the important points.' },
  none: { label: 'Just read text', prompt: null },
};

const KEY = 'reader.preferences.v1';
const store = createStore<Preferences>({ autoAction: 'explain', autoRead: false });

export const usePreferences = store.use;
export const getPreferences = store.get;

export async function loadPreferences() {
  try {
    const saved = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}');
    const next = { ...store.get(), ...saved };
    if (next.autoAction in AUTO_ACTIONS) store.set(next);
  } catch {
    // Unreadable: keep the defaults.
  }
}

export function setPreferences(patch: Partial<Preferences>) {
  store.set({ ...store.get(), ...patch });
  AsyncStorage.setItem(KEY, JSON.stringify(store.get())).catch((err) => console.warn('Could not save preferences', err));
}
