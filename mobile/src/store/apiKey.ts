import * as SecureStore from 'expo-secure-store';
import { createStore } from './createStore';

/**
 * The user's own Gemini API key, encrypted on this phone. It is sent only to Google Gemini.
 */
const KEY = 'reader.geminiApiKey';
const store = createStore<string | null>(null);

export const getApiKey = store.get;
export const useApiKey = store.use;

/** Reads the saved key into memory. Called once, before the first screen shows. */
export async function loadApiKey() {
  try {
    store.set((await SecureStore.getItemAsync(KEY)) || null);
  } catch {
    // The phone can no longer decrypt it (e.g. its keystore was reset): ask for the key again.
    store.set(null);
  }
}

/** Saves or removes the key. Throws if the phone couldn't store the change. */
export async function setApiKey(value: string | null) {
  const next = value?.trim() || null;
  try {
    if (next) await SecureStore.setItemAsync(KEY, next);
    else await SecureStore.deleteItemAsync(KEY);
  } catch {
    throw new Error(next ? "Your phone couldn't save the key. Please try again." : "Your phone couldn't remove the key. Please try again.");
  }
  store.set(next);
}

/** "AQ.Ab…wxyz": enough to recognise the key without showing it. */
export function maskKey(key: string) {
  return key.length <= 10 ? '••••••' : `${key.slice(0, 5)}••••••${key.slice(-4)}`;
}
