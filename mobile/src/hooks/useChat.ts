import { randomUUID } from 'expo-crypto';
import { useCallback } from 'react';
import { askQuestion } from '@/api/gemini';
import { useSessionStore } from '@/store/SessionContext';
import type { ChatMessage, Session } from '@/types';

const message = (role: ChatMessage['role'], content: string, isError?: boolean): ChatMessage => ({
  id: randomUUID(),
  role,
  content,
  createdAt: Date.now(),
  isError,
});

export function useChat({ id, messages, aiContext }: Session) {
  const { state, dispatch } = useSessionStore();
  const pending = Boolean(state.chatPending[id]);

  const request = useCallback(
    async (question: string, history: ChatMessage[]) => {
      if (!aiContext) return;
      dispatch({ type: 'SET_CHAT_PENDING', id, pending: true });
      try {
        const answer = await askQuestion({ content: aiContext, history, question });
        dispatch({ type: 'ADD_MESSAGE', id, message: message('assistant', answer) });
      } catch (err) {
        dispatch({ type: 'ADD_MESSAGE', id, message: message('assistant', (err as Error).message || 'Something went wrong.', true) });
      }
      dispatch({ type: 'SET_CHAT_PENDING', id, pending: false });
    },
    [aiContext, dispatch, id],
  );

  const send = useCallback(
    (question: string) => {
      const q = question.trim();
      if (!q || !aiContext || pending) return;
      dispatch({ type: 'ADD_MESSAGE', id, message: message('user', q) });
      request(q, messages);
    },
    [aiContext, dispatch, id, messages, pending, request],
  );

  /** Removes a failed answer and asks the question before it again. */
  const retry = useCallback(
    (errorMessageId: string) => {
      const index = messages.findIndex((m) => m.id === errorMessageId);
      const question = messages[index - 1];
      if (pending || question?.role !== 'user') return;
      dispatch({ type: 'REMOVE_MESSAGE', id, messageId: errorMessageId });
      request(question.content, messages.slice(0, index - 1));
    },
    [dispatch, id, messages, pending, request],
  );

  /** Asks the last question again when it never got an answer (the app was closed meanwhile). */
  const resendLast = useCallback(() => {
    const last = messages[messages.length - 1];
    if (last?.role === 'user' && !pending) request(last.content, messages.slice(0, -1));
  }, [messages, pending, request]);

  return { pending, send, retry, resendLast };
}
