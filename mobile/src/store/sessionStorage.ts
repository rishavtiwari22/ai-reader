import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@/types';

/**
 * Each session is its own entry, plus one entry listing their order. One entry for everything
 * could pass Android's limit of about 2 MB per row, after which it can't be read back.
 */
const INDEX_KEY = 'reader.sessions.index';
const sessionKey = (id: string) => `reader.session.${id}`;

export async function readSessions(): Promise<Session[]> {
  const ids: string[] = JSON.parse((await AsyncStorage.getItem(INDEX_KEY)) ?? '[]');
  const sessions: Session[] = [];
  for (const id of ids) {
    try {
      const raw = await AsyncStorage.getItem(sessionKey(id));
      if (raw) sessions.push(JSON.parse(raw));
    } catch (err) {
      console.warn('Skipped a session that could not be read', err);
    }
  }
  return sessions;
}

let saved: Session[] = [];
let queue = Promise.resolve();

export function markSaved(sessions: Session[]) {
  saved = sessions;
}

/** Writes only what changed since the last call. Calls run one after another. */
export function writeSessions(sessions: Session[]) {
  queue = queue.then(async () => {
    if (saved === sessions) return;
    try {
      const before = new Map(saved.map((s) => [s.id, s]));
      for (const s of sessions) {
        if (before.get(s.id) !== s) await AsyncStorage.setItem(sessionKey(s.id), JSON.stringify(s));
        before.delete(s.id);
      }
      await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(sessions.map((s) => s.id)));
      for (const id of before.keys()) await AsyncStorage.removeItem(sessionKey(id));
      saved = sessions;
    } catch (err) {
      console.warn('Could not save sessions', err); // `saved` is unchanged, so the next write retries
    }
  });
  return queue;
}
