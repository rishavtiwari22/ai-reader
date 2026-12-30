import { useEffect, useRef } from 'react';
import { useSessionStore } from '@/store/SessionContext';
import { useExtraction } from './useExtraction';

/** Pages still being read when Android closed the app are read again, once, at the next start. */
export function useResumeInterrupted() {
  const { state } = useSessionStore();
  const { run } = useExtraction();
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    for (const { id, images } of state.sessions) {
      const interrupted = images.filter((img) => img.status === 'extracting');
      if (interrupted.length) run(id, interrupted);
    }
  }, [state.sessions, run]);
}
