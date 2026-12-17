import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CopyButton } from '../ui/CopyButton';

interface TextSheetProps {
  open: boolean;
  initialText: string;
  title: string;
  onClose: () => void;
  onSave: (text: string) => void;
}

/** Full-screen editor for the extracted text on phones. Saving also updates the AI context. */
export function TextSheet({ open, initialText, title, onClose, onSave }: TextSheetProps) {
  const [value, setValue] = useState(initialText);
  useEffect(() => {
    if (open) setValue(initialText);
  }, [open, initialText]);

  if (!open) return null;
  const changed = value.trim() !== initialText.trim();

  return createPortal(
    <div className="fixed inset-0 z-50 flex animate-fade-in flex-col bg-white dark:bg-zinc-950" role="dialog" aria-modal="true" aria-label={title}>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-zinc-200 px-2 pt-[env(safe-area-inset-top)] dark:border-zinc-800">
        <button type="button" onClick={onClose} className="h-10 cursor-pointer rounded-lg px-3 text-[15px] text-zinc-600 dark:text-zinc-400">
          {changed ? 'Cancel' : 'Close'}
        </button>
        <h2 className="flex-1 truncate text-center text-[15px] font-semibold">{title}</h2>
        <button
          type="button"
          disabled={!changed || !value.trim()}
          onClick={() => onSave(value)}
          className="h-10 cursor-pointer rounded-lg px-3 text-[15px] font-semibold text-indigo-600 disabled:cursor-default disabled:text-zinc-400 dark:text-indigo-400"
        >
          Save
        </button>
      </header>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label="Extracted text"
        placeholder="Paste or type the text you want to ask about…"
        autoFocus={!initialText}
        className="min-h-0 flex-1 resize-none bg-transparent px-4 py-4 font-mono text-base leading-7 outline-none placeholder:font-sans placeholder:text-zinc-400"
      />
      <footer className="flex items-center justify-between border-t border-zinc-200 px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] dark:border-zinc-800">
        <span className="text-xs text-zinc-500">Fix any mistakes, then Save. The AI will use the new text.</span>
        {value && <CopyButton text={value} />}
      </footer>
    </div>,
    document.body,
  );
}
