import { randomUUID } from 'expo-crypto';
import type { ChatMessage, PageImage, Session } from '@/types';
import { deriveTitle } from '@/utils/text';

export interface SessionState {
  /** Newest first. */
  sessions: Session[];
  /** Sessions currently waiting for an AI answer. Not saved. */
  chatPending: Record<string, boolean>;
}

export type SessionAction =
  | { type: 'ADD_SESSION'; session: Session }
  | { type: 'DELETE_SESSION'; id: string }
  | { type: 'DELETE_ALL' }
  | { type: 'SET_TEXT'; id: string; text: string }
  | { type: 'APPEND_TEXT'; id: string; text: string }
  | { type: 'ADD_IMAGES'; id: string; images: PageImage[] }
  | { type: 'UPDATE_IMAGE'; id: string; imageId: string; patch: Partial<PageImage> }
  | { type: 'REMOVE_IMAGE'; id: string; imageId: string }
  | { type: 'SEND_TO_AI'; id: string }
  | { type: 'ADD_MESSAGE'; id: string; message: ChatMessage }
  | { type: 'REMOVE_MESSAGE'; id: string; messageId: string }
  | { type: 'CLEAR_CHAT'; id: string }
  | { type: 'SET_CHAT_PENDING'; id: string; pending: boolean }
  | { type: 'SET_AUTO_ASK'; id: string; value: boolean };

const DEFAULT_TITLE = 'Book scan';

export function createSession(): Session {
  const now = Date.now();
  return {
    id: randomUUID(),
    title: DEFAULT_TITLE,
    createdAt: now,
    updatedAt: now,
    text: '',
    aiContext: null,
    messages: [],
    images: [],
  };
}

function patchSession(state: SessionState, id: string, fn: (s: Session) => Partial<Session>): SessionState {
  return {
    ...state,
    sessions: state.sessions.map((s) => (s.id === id ? { ...s, ...fn(s), updatedAt: Date.now() } : s)),
  };
}

const withTitle = (text: string) => ({ text, title: deriveTitle(text) ?? DEFAULT_TITLE });

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case 'ADD_SESSION':
      return { ...state, sessions: [action.session, ...state.sessions] };

    case 'DELETE_SESSION':
      return { ...state, sessions: state.sessions.filter((s) => s.id !== action.id) };

    case 'DELETE_ALL':
      return { sessions: [], chatPending: {} };

    case 'SET_TEXT':
      return patchSession(state, action.id, () => withTitle(action.text));

    case 'APPEND_TEXT':
      return patchSession(state, action.id, (s) =>
        withTitle(s.text.trim() ? `${s.text.trimEnd()}\n\n---\n\n${action.text.trim()}` : action.text.trim()),
      );

    case 'ADD_IMAGES':
      return patchSession(state, action.id, (s) => ({ images: [...s.images, ...action.images] }));

    case 'UPDATE_IMAGE':
      return patchSession(state, action.id, (s) => ({
        images: s.images.map((img) => (img.id === action.imageId ? { ...img, ...action.patch } : img)),
      }));

    case 'REMOVE_IMAGE':
      return patchSession(state, action.id, (s) => ({ images: s.images.filter((img) => img.id !== action.imageId) }));

    case 'SEND_TO_AI':
      return patchSession(state, action.id, (s) => ({ aiContext: s.text.trim() || null }));

    case 'ADD_MESSAGE':
      return patchSession(state, action.id, (s) => ({ messages: [...s.messages, action.message] }));

    case 'REMOVE_MESSAGE':
      return patchSession(state, action.id, (s) => ({ messages: s.messages.filter((m) => m.id !== action.messageId) }));

    case 'CLEAR_CHAT':
      return patchSession(state, action.id, () => ({ messages: [] }));

    case 'SET_AUTO_ASK':
      return patchSession(state, action.id, () => ({ pendingAutoAsk: action.value }));

    case 'SET_CHAT_PENDING':
      return { ...state, chatPending: { ...state.chatPending, [action.id]: action.pending } };
  }
}
