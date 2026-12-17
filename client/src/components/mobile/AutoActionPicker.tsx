import { AUTO_ACTIONS, setPreferences, usePreferences, type AutoAction } from '../../store/preferences';

/** "After scanning:" segmented chips — what the AI does automatically after a photo. */
export function AutoActionPicker({ className = '' }: { className?: string }) {
  const { autoAction } = usePreferences();
  return (
    <div className={className}>
      <div className="mb-2 text-[13px] font-medium text-zinc-500">After scanning, automatically</div>
      <div className="scrollbar-thin -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {(Object.keys(AUTO_ACTIONS) as AutoAction[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setPreferences({ autoAction: key })}
            aria-pressed={autoAction === key}
            className={`h-10 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-medium transition-colors ${
              autoAction === key
                ? 'border-indigo-600 bg-indigo-600 text-white'
                : 'border-zinc-200 bg-white text-zinc-700 active:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
            }`}
          >
            {AUTO_ACTIONS[key].label}
          </button>
        ))}
      </div>
    </div>
  );
}
