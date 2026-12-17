import { Camera, ClipboardPaste, Images, MessageSquareText } from 'lucide-react';
import { useSessionStore } from '../../store/SessionContext';
import { isEmptySession } from '../../store/sessionReducer';
import { AUTO_ACTIONS, usePreferences } from '../../store/preferences';
import { formatRelativeTime } from '../../utils/text';
import { AutoActionPicker } from './AutoActionPicker';

interface MobileHomeProps {
  onScan: () => void;
  onUpload: () => void;
  onPaste: () => void;
}

export function MobileHome({ onScan, onUpload, onPaste }: MobileHomeProps) {
  const { state, dispatch, activeSession } = useSessionStore();
  const { autoAction } = usePreferences();
  const recent = state.sessions.filter((s) => s.id !== activeSession.id && !isEmptySession(s)).slice(0, 3);
  const hint = AUTO_ACTIONS[autoAction].prompt
    ? `You'll get "${AUTO_ACTIONS[autoAction].label.toLowerCase()}" automatically.`
    : 'The text is extracted and ready for your questions.';

  return (
    <div className="flex min-h-full flex-col px-5 pt-6 pb-8">
      <h1 className="text-[26px] leading-tight font-semibold tracking-tight">Snap a page,<br />get the answer.</h1>
      <p className="mt-2 text-[15px] text-zinc-500">{hint}</p>

      <button
        type="button"
        onClick={onScan}
        className="mt-6 flex h-48 w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-3xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 transition-transform active:scale-[0.98]"
      >
        <span className="flex size-16 items-center justify-center rounded-full bg-white/15">
          <Camera className="size-8" />
        </span>
        <span className="text-xl font-semibold">Scan a page</span>
        <span className="-mt-2 text-sm text-white/75">Opens your camera</span>
      </button>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onUpload}
          className="flex h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white text-[15px] font-medium active:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:active:bg-zinc-800"
        >
          <Images className="size-5" /> Photos
        </button>
        <button
          type="button"
          onClick={onPaste}
          className="flex h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white text-[15px] font-medium active:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:active:bg-zinc-800"
        >
          <ClipboardPaste className="size-5" /> Paste text
        </button>
      </div>

      <AutoActionPicker className="mt-7" />

      {recent.length > 0 && (
        <div className="mt-7">
          <div className="mb-2 text-[13px] font-medium text-zinc-500">Continue where you left off</div>
          <div className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {recent.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => dispatch({ type: 'SELECT_SESSION', id: s.id })}
                className="flex w-full cursor-pointer items-center gap-3 bg-white px-4 py-3 text-left active:bg-zinc-100 dark:bg-zinc-900 dark:active:bg-zinc-800"
              >
                <MessageSquareText className="size-5 shrink-0 text-zinc-400" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{s.title}</span>
                  <span className="block text-xs text-zinc-500">
                    {s.messages.length} message{s.messages.length === 1 ? '' : 's'} · {formatRelativeTime(s.updatedAt)}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
