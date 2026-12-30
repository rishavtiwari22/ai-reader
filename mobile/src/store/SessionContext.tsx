import { createContext, useContext, useEffect, useReducer, useRef, type Dispatch, type ReactNode } from 'react';
import { AppState } from 'react-native';
import type { Session } from '@/types';
import { deletePage, deleteUnusedPages } from '@/utils/image';
import { sessionReducer, type SessionAction, type SessionState } from './sessionReducer';
import { markSaved, readSessions, writeSessions } from './sessionStorage';

const pageIds = (sessions: Session[]) => new Set(sessions.flatMap((s) => s.images.map((img) => img.id)));

/** Reads the saved sessions. Called once, before the first screen shows. */
export async function loadSessions(): Promise<Session[]> {
  try {
    const sessions = await readSessions();
    markSaved(sessions);
    deleteUnusedPages(pageIds(sessions));
    return sessions;
  } catch (err) {
    console.warn('Could not read saved sessions', err);
    return [];
  }
}

const SessionContext = createContext<{ state: SessionState; dispatch: Dispatch<SessionAction> } | null>(null);

export function SessionProvider({ initialSessions, children }: { initialSessions: Session[]; children: ReactNode }) {
  const [state, dispatch] = useReducer(sessionReducer, { sessions: initialSessions, chatPending: {} });
  const { sessions } = state;

  // Save shortly after a change, and at once when the app goes to the background.
  useEffect(() => {
    const timer = setTimeout(() => writeSessions(sessions), 300);
    const sub = AppState.addEventListener('change', (next) => {
      if (next !== 'active') writeSessions(sessions);
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [sessions]);

  // Delete the photos of removed pages and sessions.
  const knownPages = useRef(pageIds(initialSessions));
  useEffect(() => {
    const current = pageIds(sessions);
    for (const id of knownPages.current) if (!current.has(id)) deletePage(id);
    knownPages.current = current;
  }, [sessions]);

  return <SessionContext.Provider value={{ state, dispatch }}>{children}</SessionContext.Provider>;
}

export function useSessionStore() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSessionStore must be used inside <SessionProvider>');
  return ctx;
}
