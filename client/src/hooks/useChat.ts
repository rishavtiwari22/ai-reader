import { useCallback } from 'react';
import { askQuestion } from '../api/readerApi';
import { useSessionStore } from '../store/SessionContext';
import type { ChatMessage, Session } from '../types';
import { createId } from '../utils/id';
import { warmUpVoice } from '../utils/speech';

export function useChat(session: Session) {
  const { state, dispatch } = useSessionStore();
  const pending = Boolean(state.chatPending[session.id]);

  const send = useCallback(
    async (question: string, historyOverride?: ChatMessage[]) => {
      const q = question.trim();
      if (!q || !session.aiContext || pending) return;
      const sessionId = session.id;
      const history = historyOverride ?? session.messages;

      if (!historyOverride) {
        dispatch({
          type: 'ADD_MESSAGE',
          id: sessionId,
          message: { id: createId(), role: 'user', content: q, createdAt: Date.now() },
        });
      }
      dispatch({ type: 'SET_CHAT_PENDING', id: sessionId, pending: true });
      warmUpVoice(); // get the voice ready while the AI is thinking
      try {
        const { answer } = await askQuestion({ content: session.aiContext, history, question: q });
        dispatch({
          type: 'ADD_MESSAGE',
          id: sessionId,
          message: { id: createId(), role: 'assistant', content: answer, createdAt: Date.now() },
        });
      } catch (err) {
        dispatch({
          type: 'ADD_MESSAGE',
          id: sessionId,
          message: {
            id: createId(),
            role: 'assistant',
            content: (err as Error).message || 'Something went wrong.',
            createdAt: Date.now(),
            isError: true,
          },
        });
      } finally {
        dispatch({ type: 'SET_CHAT_PENDING', id: sessionId, pending: false });
      }
    },
    [dispatch, pending, session.aiContext, session.id, session.messages],
  );

  /** Removes a failed answer and asks the preceding question again. */
  const retry = useCallback(
    (errorMessageId: string) => {
      const idx = session.messages.findIndex((m) => m.id === errorMessageId);
      const question = session.messages[idx - 1];
      if (idx < 1 || question?.role !== 'user') return;
      dispatch({ type: 'REMOVE_MESSAGE', id: session.id, messageId: errorMessageId });
      send(question.content, session.messages.slice(0, idx - 1));
    },
    [dispatch, send, session.id, session.messages],
  );

  /** Asks the last question again when it never got an answer (e.g. the page reloaded mid-request). */
  const resendLast = useCallback(() => {
    const last = session.messages[session.messages.length - 1];
    if (last?.role !== 'user') return;
    send(last.content, session.messages.slice(0, -1));
  }, [send, session.messages]);

  const clear = useCallback(() => dispatch({ type: 'CLEAR_CHAT', id: session.id }), [dispatch, session.id]);

  return { messages: session.messages, pending, send, retry, resendLast, clear };
}
