import { useCallback, useEffect, useState } from 'react';

export type ThemePreference = 'light' | 'dark' | 'system';
const KEY = 'reader.theme';

const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;

export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>(
    () => (localStorage.getItem(KEY) as ThemePreference | null) ?? 'system',
  );
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    const apply = () => {
      const dark = preference === 'dark' || (preference === 'system' && systemDark());
      document.documentElement.classList.toggle('dark', dark);
      setIsDark(dark);
    };
    apply();
    localStorage.setItem(KEY, preference);
    if (preference !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [preference]);

  const toggle = useCallback(() => setPreference(isDark ? 'light' : 'dark'), [isDark]);
  return { preference, setPreference, isDark, toggle };
}
