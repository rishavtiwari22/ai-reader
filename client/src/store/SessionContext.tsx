import { createContext, useContext, useEffect, useMemo, useReducer, useRef, type Dispatch, type ReactNode } from 'react';
import type { CapturedImage, Session } from '../types';
import { deleteImages, loadAllImages, saveImages, type StoredImage } from '../utils/imageStore';
import { createSession, sessionReducer, type SessionAction, type SessionState } from './sessionReducer';

const STORAGE_KEY = 'reader.sessions.v1';
const MAX_STORED_SESSIONS = 50;

interface StoredState {
  sessions: Session[];
  activeId: string;
}

function loadInitialState(): SessionState {
  const base = { images: {}, chatPending: {}, imagesHydrated: false };
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as StoredState | null;
    if (stored?.sessions?.length) {
      const activeId = stored.sessions.some((s) => s.id === stored.activeId) ? stored.activeId : stored.sessions[0].id;
      return { ...base, sessions: stored.sessions, activeId };
    }
  } catch {
    // Corrupt storage: start fresh.
  }
  const session = createSession();
  return { ...base, sessions: [session], activeId: session.id };
}

function writeSessions(state: SessionState) {
  const data: StoredState = { sessions: state.sessions.slice(0, MAX_STORED_SESSIONS), activeId: state.activeId };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('Could not save sessions to localStorage', err);
  }
}

interface SessionContextValue {
  state: SessionState;
  dispatch: Dispatch<SessionAction>;
  activeSession: Session;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(sessionReducer, undefined, loadInitialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Sessions (text + chat) → localStorage, debounced while typing…
  useEffect(() => {
    const handle = setTimeout(() => writeSessions(state), 300);
    return () => clearTimeout(handle);
  }, [state.sessions, state.activeId]);

  // …and immediately when the page is hidden: phones may unload a background tab (e.g. while the
  // camera app is open) without any further warning.
  useEffect(() => {
    const flush = () => writeSessions(stateRef.current);
    const onVisibility = () => document.visibilityState === 'hidden' && flush();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
    };
  }, []);

  // Restore saved images once.
  useEffect(() => {
    let cancelled = false;
    loadAllImages()
      .then((records) => {
        if (cancelled) return;
        const images: Record<string, CapturedImage[]> = {};
        for (const { sessionId, order: _order, ...img } of records) {
          (images[sessionId] ??= []).push({ ...img, url: URL.createObjectURL(img.blob) });
        }
        dispatch({ type: 'HYDRATE_IMAGES', images });
      })
      .catch((err) => {
        console.warn('Could not load saved images', err);
        if (!cancelled) dispatch({ type: 'HYDRATE_IMAGES', images: {} });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Mirror image changes to IndexedDB (only after hydration, so nothing saved gets deleted).
  const savedRef = useRef(new Map<string, CapturedImage>());
  const savedOrderRef = useRef(new Map<string, number>());
  useEffect(() => {
    if (!state.imagesHydrated) return;
    const saved = savedRef.current;
    const savedOrder = savedOrderRef.current;
    const toSave: StoredImage[] = [];
    const seen = new Set<string>();
    for (const [sessionId, list] of Object.entries(state.images)) {
      list.forEach((img, order) => {
        seen.add(img.id);
        // Re-save when the image changed or moved (order is its position in the session).
        if (saved.get(img.id) !== img || savedOrder.get(img.id) !== order) {
          savedOrder.set(img.id, order);
          const { url: _url, ...rest } = img;
          toSave.push({ ...rest, sessionId, order });
          saved.set(img.id, img);
        }
      });
    }
    const toDelete = [...saved.keys()].filter((id) => !seen.has(id));
    toDelete.forEach((id) => {
      saved.delete(id);
      savedOrder.delete(id);
    });
    saveImages(toSave).catch((err) => console.warn('Could not save images', err));
    deleteImages(toDelete).catch((err) => console.warn('Could not delete images', err));
  }, [state.images, state.imagesHydrated]);

  const activeSession = state.sessions.find((s) => s.id === state.activeId) ?? state.sessions[0];
  const value = useMemo(() => ({ state, dispatch, activeSession }), [state, activeSession]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSessionStore() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSessionStore must be used inside <SessionProvider>');
  return ctx;
}
