import { Eye, PencilLine, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Session } from '../../types';
import { countWords } from '../../utils/text';
import { Button } from '../ui/Button';
import { CopyButton } from '../ui/CopyButton';
import { Markdown } from '../ui/Markdown';

interface ExtractedTextEditorProps {
  session: Session;
  extracting: boolean;
  /** Show the editor even when empty (manual text entry). */
  forceVisible?: boolean;
  onChange: (text: string) => void;
  onSendToAI: () => void;
}

export function ExtractedTextEditor({ session, extracting, forceVisible, onChange, onSendToAI }: ExtractedTextEditorProps) {
  const [view, setView] = useState<'edit' | 'preview'>('edit');
  const text = session.text;
  const hasText = text.trim().length > 0;
  const sent = session.aiContext !== null;
  const inSync = sent && session.aiContext === text.trim();

  if (!hasText && !extracting && !forceVisible) return null;

  return (
    <section className="animate-fade-in overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
      <header className="flex flex-wrap items-center gap-2 border-b border-zinc-200 px-3 py-2 dark:border-zinc-800">
        <h3 className="pl-1 text-sm font-medium">Extracted text</h3>
        <div className="ml-1 flex rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800">
          {(['edit', 'preview'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              aria-pressed={view === v}
              className={`flex h-6 cursor-pointer items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors ${
                view === v ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-50' : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              {v === 'edit' ? <PencilLine className="size-3" /> : <Eye className="size-3" />}
              {v === 'edit' ? 'Edit' : 'Preview'}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-0.5">
          {hasText && <CopyButton text={text} />}
          {hasText && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs text-zinc-500 hover:bg-zinc-100 hover:text-red-600 dark:hover:bg-zinc-800"
            >
              <Trash2 className="size-3.5" /> Clear
            </button>
          )}
        </div>
      </header>

      {extracting && !hasText ? (
        <div className="space-y-3 p-5" aria-live="polite">
          <p className="text-sm text-zinc-500">Gemini is reading your image…</p>
          {[92, 100, 76, 88, 54].map((w, i) => (
            <div key={i} className="h-3 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" style={{ width: `${w}%` }} />
          ))}
        </div>
      ) : view === 'edit' ? (
        <textarea
          value={text}
          onChange={(e) => onChange(e.target.value)}
          spellCheck
          aria-label="Extracted text"
          placeholder="Extracted text appears here. You can also paste or type text."
          className="scrollbar-thin block h-[45vh] min-h-56 w-full resize-y bg-transparent px-5 py-4 font-mono text-[13px] leading-6 outline-none placeholder:text-zinc-400"
        />
      ) : (
        <div className="scrollbar-thin h-[45vh] min-h-56 overflow-y-auto px-5 py-4">
          <Markdown>{text}</Markdown>
        </div>
      )}

      <footer className="flex flex-wrap items-center gap-3 border-t border-zinc-200 bg-zinc-50/70 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/60">
        <span className="text-xs text-zinc-500 tabular-nums">
          {countWords(text).toLocaleString()} words · {text.length.toLocaleString()} chars
          {extracting && hasText && ' · reading more…'}
        </span>
        <span className="ml-auto text-xs text-zinc-500">
          {inSync ? 'AI is using this text' : sent ? 'Edited since sending' : 'Review, then send'}
        </span>
        <Button
          variant="primary"
          icon={<Sparkles className="size-4" />}
          onClick={onSendToAI}
          disabled={!hasText || inSync}
        >
          {sent && !inSync ? 'Update AI context' : inSync ? 'Sent to AI' : 'Send to AI'}
        </Button>
      </footer>
    </section>
  );
}
