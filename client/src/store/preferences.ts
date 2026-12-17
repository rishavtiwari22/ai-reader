import { useSyncExternalStore } from 'react';

export type AutoAction = 'explain' | 'summary' | 'points' | 'none';

export interface Preferences {
  /** What the AI does by itself right after a page is scanned (phone layout). */
  autoAction: AutoAction;
  /** Speak new answers aloud automatically. */
  autoRead: boolean;
  /** natural = Piper neural voice (downloads once); device = the phone/browser's built-in voice. */
  voice: 'natural' | 'device';
}

export const AUTO_ACTIONS: Record<AutoAction, { label: string; prompt: string | null }> = {
  explain: { label: 'Explain simply', prompt: 'Explain this page in simple words' },
  summary: { label: 'Summarize', prompt: 'Summarize this page.' },
  points: { label: 'Key points', prompt: 'Give me the important points.' },
  none: { label: 'Just read text', prompt: null },
};

const KEY = 'reader.preferences.v1';
const DEFAULTS: Preferences = { autoAction: 'explain', autoRead: false, voice: 'natural' };

function load(): Preferences {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return DEFAULTS;
  }
}

let current = load();
const listeners = new Set<() => void>();

export function setPreferences(patch: Partial<Preferences>) {
  current = { ...current, ...patch };
  localStorage.setItem(KEY, JSON.stringify(current));
  listeners.forEach((l) => l());
}

export const getPreferences = () => current;

export function usePreferences() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
  );
}
