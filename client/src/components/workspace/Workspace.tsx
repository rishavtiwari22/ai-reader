import { BookOpen, Monitor, PencilLine } from 'lucide-react';
import { useCallback, useState, type ReactNode } from 'react';
import { useExtraction, type NewImage } from '../../hooks/useExtraction';
import { useSessionStore } from '../../store/SessionContext';
import type { WorkspaceMode } from '../../types';
import { Banner } from '../ui/Banner';
import { BookScannerPanel } from './BookScannerPanel';
import { ExtractedTextEditor } from './ExtractedTextEditor';
import { ImageStrip } from './ImageStrip';
import { ScreenCapturePanel } from './ScreenCapturePanel';
import { StartScreen } from './StartScreen';

export function Workspace({ onSentToAI }: { onSentToAI: () => void }) {
  const { state, dispatch, activeSession: session } = useSessionStore();
  const { addAndExtract, retry } = useExtraction();
  const images = state.images[session.id] ?? [];
  const extracting = images.some((img) => img.status === 'extracting');
  const [manualEntry, setManualEntry] = useState(false);
  const missingImages = state.imagesHydrated && session.imageCount > images.length;

  const setMode = useCallback((mode: WorkspaceMode) => dispatch({ type: 'SET_MODE', id: session.id, mode }), [dispatch, session.id]);

  const onScreenshot = useCallback(
    (blob: Blob) => {
      const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      addAndExtract(session.id, [{ blob, name: `screen-${time}.jpg` }], 'screen');
    },
    [addAndExtract, session.id],
  );

  const onBookImages = useCallback(
    (files: NewImage[]) => addAndExtract(session.id, files, 'document'),
    [addAndExtract, session.id],
  );

  if (session.mode === 'home' && !session.text.trim()) {
    return <StartScreen onSelect={setMode} />;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-8 sm:py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-semibold tracking-tight">{session.title}</h1>
          <p className="mt-0.5 text-[13px] text-zinc-500">
            {session.mode === 'screen'
              ? 'Capture your screen, review the text, then send it to the AI.'
              : session.mode === 'book'
                ? 'Upload or photograph pages, review the text, then send it to the AI.'
                : 'Review the text, then send it to the AI.'}
          </p>
        </div>
        <div className="flex rounded-lg border border-zinc-200 p-0.5 dark:border-zinc-800">
          <ModeTab active={session.mode === 'screen'} onClick={() => setMode('screen')} icon={<Monitor className="size-3.5" />}>
            Screen
          </ModeTab>
          <ModeTab active={session.mode === 'book'} onClick={() => setMode('book')} icon={<BookOpen className="size-3.5" />}>
            Book / image
          </ModeTab>
        </div>
      </header>

      {session.mode === 'screen' && <ScreenCapturePanel onCapture={onScreenshot} busy={extracting} />}
      {session.mode === 'book' && <BookScannerPanel onImages={onBookImages} />}

      {missingImages && (
        <Banner tone="info">Some captured images couldn't be restored, but the extracted text and chat are saved.</Banner>
      )}

      <ImageStrip
        images={images}
        onRemove={(img) => dispatch({ type: 'REMOVE_IMAGE', id: session.id, imageId: img.id })}
        onRetry={(img) => retry(session.id, img)}
      />

      <ExtractedTextEditor
        session={session}
        extracting={extracting}
        forceVisible={manualEntry}
        onChange={(text) => dispatch({ type: 'SET_TEXT', id: session.id, text })}
        onSendToAI={() => {
          dispatch({ type: 'SEND_TO_AI', id: session.id });
          onSentToAI();
        }}
      />

      {!manualEntry && !session.text.trim() && !extracting && images.length === 0 && (
        <button
          type="button"
          onClick={() => setManualEntry(true)}
          className="mx-auto flex cursor-pointer items-center gap-1.5 text-[13px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <PencilLine className="size-3.5" /> Or paste text manually
        </button>
      )}
    </div>
  );
}

function ModeTab({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: ReactNode; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium transition-colors ${
        active ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
      }`}
    >
      {icon}
      {children}
    </button>
  );
}
