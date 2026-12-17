import { ArrowUp, Camera } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';
import { Spinner } from '../ui/Spinner';

interface MobileDockProps {
  suggestions: string[];
  onAsk: (q: string) => void;
  onScan: () => void;
  canAsk: boolean;
  busy: boolean;
}

/** Bottom bar in thumb reach: one-tap follow-ups, a camera button for the next page, and a question box. */
export function MobileDock({ suggestions, onAsk, onScan, canAsk, busy }: MobileDockProps) {
  const [value, setValue] = useState('');

  const submit = () => {
    const q = value.trim();
    if (!q || !canAsk || busy) return;
    onAsk(q);
    setValue('');
    (document.activeElement as HTMLElement | null)?.blur(); // hide the keyboard so the answer is visible
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="shrink-0 border-t border-zinc-200 bg-white/95 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
      {canAsk && suggestions.length > 0 && (
        <div className="scrollbar-thin flex gap-2 overflow-x-auto px-3 pt-2.5">
          {suggestions.map((q) => (
            <button
              key={q}
              type="button"
              disabled={busy}
              onClick={() => onAsk(q)}
              className="h-9 shrink-0 cursor-pointer rounded-full border border-zinc-200 bg-zinc-50 px-3.5 text-[13px] font-medium text-zinc-700 active:bg-zinc-200 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:active:bg-zinc-800"
            >
              {q}
            </button>
          ))}
        </div>
      )}
      <div className="flex items-center gap-2 px-3 pt-2.5">
        <button
          type="button"
          onClick={onScan}
          aria-label="Scan another page"
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-zinc-100 text-zinc-700 active:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:active:bg-zinc-700"
        >
          <Camera className="size-5" />
        </button>
        <div className="flex h-11 min-w-0 flex-1 items-center rounded-full border border-zinc-200 bg-white pr-1 pl-4 dark:border-zinc-800 dark:bg-zinc-900">
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
            enterKeyHint="send"
            disabled={!canAsk}
            maxLength={4000}
            aria-label="Ask a question"
            placeholder={canAsk ? 'Ask about this page…' : 'Scan a page first'}
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-zinc-400 disabled:opacity-60"
          />
          <button
            type="button"
            onClick={submit}
            disabled={!value.trim() || !canAsk || busy}
            aria-label="Send"
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-indigo-600 text-white disabled:bg-zinc-200 disabled:text-zinc-400 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-600"
          >
            {busy ? <Spinner className="size-4" /> : <ArrowUp className="size-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
