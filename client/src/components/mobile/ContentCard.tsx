import { AlertCircle, ChevronRight, Plus, RotateCw } from 'lucide-react';
import { useElapsed, waitingMessage } from '../../hooks/useElapsed';
import type { CapturedImage, Session } from '../../types';
import { countWords } from '../../utils/text';
import { Spinner } from '../ui/Spinner';

interface ContentCardProps {
  session: Session;
  images: CapturedImage[];
  onAddPage: () => void;
  onOpenText: () => void;
  onRetry: (image: CapturedImage) => void;
}

/** The scanned pages and extracted text, compact, at the top of the phone feed. */
export function ContentCard({ session, images, onAddPage, onOpenText, onRetry }: ContentCardProps) {
  const extracting = images.some((i) => i.status === 'extracting');
  const seconds = useElapsed(extracting);
  const failed = images.filter((i) => i.status === 'error');
  const text = session.text.trim();
  const preview = text.replace(/[#*_`>|-]/g, '').replace(/\s+/g, ' ').slice(0, 220);

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      {images.length > 0 && (
        <div className="scrollbar-thin flex gap-2 overflow-x-auto p-3 pb-0">
          {images.map((img, i) => (
            <div key={img.id} className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800">
              <img src={img.url} alt={`Page ${i + 1}`} className="size-full object-cover" />
              {img.status === 'extracting' && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-white">
                  <Spinner className="size-5" />
                </div>
              )}
              {img.status === 'error' && (
                <button
                  type="button"
                  onClick={() => onRetry(img)}
                  aria-label={`Retry page ${i + 1}`}
                  className="absolute inset-0 flex cursor-pointer items-center justify-center bg-red-600/70 text-white"
                >
                  <RotateCw className="size-5" />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={onAddPage}
            className="flex size-16 shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-dashed border-zinc-300 text-[11px] font-medium text-zinc-500 active:bg-zinc-100 dark:border-zinc-700 dark:active:bg-zinc-800"
          >
            <Plus className="size-5" />
            Page
          </button>
        </div>
      )}

      {extracting && !text ? (
        <div className="space-y-2 p-4" aria-live="polite">
          <p className="text-[15px] font-medium">{waitingMessage('Reading your page…', seconds)}</p>
          <div className="h-2.5 w-11/12 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-2.5 w-8/12 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
        </div>
      ) : text ? (
        <button type="button" onClick={onOpenText} className="block w-full cursor-pointer p-4 text-left active:bg-zinc-50 dark:active:bg-zinc-800/60">
          <p className="line-clamp-3 text-sm leading-6 text-zinc-600 dark:text-zinc-400">{preview}</p>
          <span className="mt-2 flex items-center gap-1 text-[13px] font-medium text-indigo-600 dark:text-indigo-400">
            {countWords(text).toLocaleString()} words{extracting ? ' · reading more…' : ''} · View & edit text
            <ChevronRight className="size-4" />
          </span>
        </button>
      ) : null}

      {failed.length > 0 && (
        <div className="flex items-start gap-2 border-t border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>
            {failed[0].error ?? 'Could not read this page.'} Tap the red page to retry, or take a clearer photo.
          </span>
        </div>
      )}
    </div>
  );
}
