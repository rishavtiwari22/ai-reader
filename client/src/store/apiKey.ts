import { useSyncExternalStore } from 'react';

/**
 * The user's own Gemini API key, kept only in this browser (localStorage).
 * It's sent to this app's server in the X-Gemini-Api-Key header, which uses it
 * for that request only.
 */

const KEY = 'reader.geminiApiKey';
const listeners = new Set<() => void>();

function read() {
  try {
    return localStorage.getItem(KEY) || null;
  } catch {
    return null;
  }
}

let current = read();

export function getApiKey() {
  return current;
}

export function setApiKey(value: string | null) {
  current = value?.trim() || null;
  try {
    if (current) localStorage.setItem(KEY, current);
    else localStorage.removeItem(KEY);
  } catch {
    // storage unavailable (private mode): key lasts for this visit only
  }
  listeners.forEach((l) => l());
}

export function useApiKey() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      // keep several open tabs in sync
      const onStorage = (e: StorageEvent) => {
        if (e.key === KEY) {
          current = read();
          cb();
        }
      };
      window.addEventListener('storage', onStorage);
      return () => {
        listeners.delete(cb);
        window.removeEventListener('storage', onStorage);
      };
    },
    () => current,
  );
}

/** "AQ.Ab…wxyz" — enough to recognise the key without showing it. */
export function maskKey(key: string) {
  return key.length <= 10 ? '••••••' : `${key.slice(0, 5)}••••••${key.slice(-4)}`;
}
