import { Sparkles } from 'lucide-react';

export function SuggestedQuestions({
  suggestions,
  onPick,
  disabled,
  compact,
}: {
  suggestions: string[];
  onPick: (q: string) => void;
  disabled?: boolean;
  compact?: boolean;
}) {
  return (
    <div className={compact ? 'scrollbar-thin flex gap-2 overflow-x-auto pb-1' : 'flex flex-wrap gap-2'}>
      {suggestions.map((q) => (
        <button
          key={q}
          type="button"
          disabled={disabled}
          onClick={() => onPick(q)}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-[13px] text-zinc-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
        >
          {!compact && <Sparkles className="size-3.5 text-indigo-500" />}
          {q}
        </button>
      ))}
    </div>
  );
}
