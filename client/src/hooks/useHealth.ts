import { useCallback, useEffect, useState } from 'react';
import { getHealth } from '../api/readerApi';
import type { HealthInfo } from '../types';

/** Polls GET /api/health so the UI can warn when the backend or API key is missing. */
export function useHealth(intervalMs = 30_000) {
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  const check = useCallback(async (signal?: AbortSignal) => {
    setChecking(true);
    try {
      setHealth(await getHealth(signal));
      setError(null);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setHealth(null);
      setError((err as Error).message);
    } finally {
      if (!signal?.aborted) setChecking(false);
    }
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    check(ctrl.signal);
    const id = setInterval(() => check(ctrl.signal), intervalMs);
    return () => {
      ctrl.abort();
      clearInterval(id);
    };
  }, [check, intervalMs]);

  return { health, error, checking, recheck: () => check() };
}
