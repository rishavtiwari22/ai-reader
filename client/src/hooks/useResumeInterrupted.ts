import { useEffect, useRef } from 'react';
import { useSessionStore } from '../store/SessionContext';
import { useExtraction } from './useExtraction';

/**
 * After a reload, images that were still being read when the page went away come back with
 * status "extracting". Read them again, once, so the user doesn't have to do anything.
 */
export function useResumeInterrupted(autoSend: boolean) {
  const { state } = useSessionStore();
  const { retry } = useExtraction();
  const done = useRef(false);

  useEffect(() => {
    if (!state.imagesHydrated || done.current) return;
    done.current = true;
    for (const [sessionId, list] of Object.entries(state.images)) {
      const session = state.sessions.find((s) => s.id === sessionId);
      for (const img of list) {
        if (img.status === 'extracting') retry(sessionId, img, { autoSend: autoSend || Boolean(session?.pendingAutoAsk) });
      }
    }
  }, [state.imagesHydrated, state.images, state.sessions, retry, autoSend]);
}
