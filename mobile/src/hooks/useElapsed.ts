import { useEffect, useState } from 'react';

/** Seconds elapsed while `active` is true (starts again from 0 each time). */
export function useElapsed(active: boolean) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!active) return;
    const start = Date.now();
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => {
      clearInterval(id);
      setSeconds(0);
    };
  }, [active]);
  return seconds;
}

/** Friendly progress text that changes when the AI is slow, so a wait never looks frozen. */
export function waitingMessage(base: string, seconds: number) {
  if (seconds >= 25) return `${base} Gemini is very busy right now, almost there…`;
  if (seconds >= 8) return `${base} Gemini is busy, hang on…`;
  return base;
}
