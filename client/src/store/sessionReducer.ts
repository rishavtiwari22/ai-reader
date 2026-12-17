import type { CapturedImage, ChatMessage, Session, WorkspaceMode } from '../types';
import { createId } from '../utils/id';
import { deriveTitle } from '../utils/text';

export interface SessionState {
  sessions: Session[];
  activeId: string;
  /** Captured images per session (in memory only). */
  images: Record<string, CapturedImage[]>;
  /** Sessions currently waiting for an AI answer. */
  chatPending: Record<string, boolean>;
  /** True once saved images have been loaded from IndexedDB. */
  imagesHydrated: boolean;
}

export type SessionAction =
  | { type: 'NEW_SESSION'; mode?: WorkspaceMode }
  | { type: 'SELECT_SESSION'; id: string }
  | { type: 'DELETE_SESSION'; id: string }
  | { type: 'DELETE_ALL' }
  | { type: 'SET_MODE'; id: string; mode: WorkspaceMode }
  | { type: 'SET_TEXT'; id: string; text: string }
  | { type: 'APPEND_TEXT'; id: string; text: string }
  | { type: 'ADD_IMAGES'; id: string; images: CapturedImage[] }
  | { type: 'UPDATE_IMAGE'; id: string; imageId: string; patch: Partial<CapturedImage> }
  | { type: 'REMOVE_IMAGE'; id: string; imageId: string }
  | { type: 'SEND_TO_AI'; id: string }
  | { type: 'ADD_MESSAGE'; id: string; message: ChatMessage }
  | { type: 'REMOVE_MESSAGE'; id: string; messageId: string }
  | { type: 'CLEAR_CHAT'; id: string }
  | { type: 'SET_CHAT_PENDING'; id: string; pending: boolean }
  | { type: 'SET_AUTO_ASK'; id: string; value: boolean }
  | { type: 'HYDRATE_IMAGES'; images: Record<string, CapturedImage[]> };

const DEFAULT_TITLES: Record<WorkspaceMode, string> = {
  home: 'New session',
  screen: 'Screen capture',
  book: 'Book scan',
};

export function createSession(mode: WorkspaceMode = 'home'): Session {
  const now = Date.now();
  return {
    id: createId(),
    title: DEFAULT_TITLES[mode],
    autoTitle: true,
    createdAt: now,
    updatedAt: now,
    mode,
    text: '',
    aiContext: null,
    messages: [],
    imageCount: 0,
  };
}

export const isEmptySession = (s: Session) => !s.text.trim() && s.imageCount === 0 && s.messages.length === 0;

function patchSession(state: SessionState, id: string, fn: (s: Session) => Partial<Session>): SessionState {
  return {
    ...state,
    sessions: state.sessions.map((s) => (s.id === id ? { ...s, ...fn(s), updatedAt: Date.now() } : s)),
  };
}

function withAutoTitle(s: Session, text: string): Partial<Session> {
  if (!s.autoTitle) return { text };
  return { text, title: deriveTitle(text) ?? DEFAULT_TITLES[s.mode] };
}

function revokeImages(images: CapturedImage[] = []) {
  for (const img of images) URL.revokeObjectURL(img.url);
}

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case 'NEW_SESSION': {
      // Reuse the active session if it is still empty instead of piling up blank ones.
      const active = state.sessions.find((s) => s.id === state.activeId);
      if (active && isEmptySession(active)) {
        const mode = action.mode ?? 'home';
        return patchSession(state, active.id, () => ({ mode, title: DEFAULT_TITLES[mode], autoTitle: true }));
      }
      const session = createSession(action.mode);
      return { ...state, sessions: [session, ...state.sessions], activeId: session.id };
    }

    case 'SELECT_SESSION':
      return state.sessions.some((s) => s.id === action.id) ? { ...state, activeId: action.id } : state;

    case 'DELETE_SESSION': {
      revokeImages(state.images[action.id]);
      const { [action.id]: _removed, ...images } = state.images;
      let sessions = state.sessions.filter((s) => s.id !== action.id);
      if (sessions.length === 0) sessions = [createSession()];
      const activeId = state.activeId === action.id ? sessions[0].id : state.activeId;
      return { ...state, sessions, images, activeId };
    }

    case 'DELETE_ALL': {
      Object.values(state.images).forEach(revokeImages);
      const session = createSession();
      return { sessions: [session], activeId: session.id, images: {}, chatPending: {}, imagesHydrated: true };
    }

    case 'SET_MODE':
      return patchSession(state, action.id, (s) => ({
        mode: action.mode,
        ...(s.autoTitle && !s.text.trim() ? { title: DEFAULT_TITLES[action.mode] } : {}),
      }));

    case 'SET_TEXT':
      return patchSession(state, action.id, (s) => withAutoTitle(s, action.text));

    case 'APPEND_TEXT':
      return patchSession(state, action.id, (s) => {
        const text = s.text.trim() ? `${s.text.trimEnd()}\n\n---\n\n${action.text.trim()}` : action.text.trim();
        return withAutoTitle(s, text);
      });

    case 'ADD_IMAGES': {
      const images = [...(state.images[action.id] ?? []), ...action.images];
      const next = patchSession(state, action.id, () => ({ imageCount: images.length }));
      return { ...next, images: { ...state.images, [action.id]: images } };
    }

    case 'UPDATE_IMAGE': {
      const list = state.images[action.id];
      if (!list) return state;
      return {
        ...state,
        images: {
          ...state.images,
          [action.id]: list.map((img) => (img.id === action.imageId ? { ...img, ...action.patch } : img)),
        },
      };
    }

    case 'REMOVE_IMAGE': {
      const list = state.images[action.id] ?? [];
      revokeImages(list.filter((img) => img.id === action.imageId));
      const images = list.filter((img) => img.id !== action.imageId);
      const next = patchSession(state, action.id, () => ({ imageCount: images.length }));
      return { ...next, images: { ...state.images, [action.id]: images } };
    }

    case 'SEND_TO_AI':
      return patchSession(state, action.id, (s) => ({ aiContext: s.text.trim() }));

    case 'ADD_MESSAGE':
      return patchSession(state, action.id, (s) => ({ messages: [...s.messages, action.message] }));

    case 'REMOVE_MESSAGE':
      return patchSession(state, action.id, (s) => ({
        messages: s.messages.filter((m) => m.id !== action.messageId),
      }));

    case 'CLEAR_CHAT':
      return patchSession(state, action.id, () => ({ messages: [] }));

    case 'SET_AUTO_ASK':
      return patchSession(state, action.id, () => ({ pendingAutoAsk: action.value }));

    case 'HYDRATE_IMAGES': {
      // Keep any images captured before hydration finished; add saved ones for known sessions.
      const known = new Set(state.sessions.map((s) => s.id));
      const images = { ...state.images };
      for (const [sessionId, list] of Object.entries(action.images)) {
        if (!known.has(sessionId)) {
          revokeImages(list);
          continue;
        }
        const existing = images[sessionId] ?? [];
        const ids = new Set(existing.map((i) => i.id));
        images[sessionId] = [...list.filter((i) => !ids.has(i.id)), ...existing];
      }
      return { ...state, images, imagesHydrated: true };
    }

    case 'SET_CHAT_PENDING':
      return { ...state, chatPending: { ...state.chatPending, [action.id]: action.pending } };

    default:
      return state;
  }
}
