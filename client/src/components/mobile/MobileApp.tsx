import { Menu, Plus } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useChat } from '../../hooks/useChat';
import { useElapsed, waitingMessage } from '../../hooks/useElapsed';
import { useExtraction } from '../../hooks/useExtraction';
import type { useHealth } from '../../hooks/useHealth';
import { useSessionStore } from '../../store/SessionContext';
import { AUTO_ACTIONS, usePreferences } from '../../store/preferences';
import type { CapturedImage } from '../../types';
import { pickImages } from '../../utils/filePicker';
import { prepareFiles } from '../../utils/image';
import { speak } from '../../utils/speech';
import { ChatMessageItem, TypingIndicator } from '../chat/ChatMessageItem';
import { getSuggestions } from '../chat/suggestions';
import { Sidebar } from '../layout/Sidebar';
import { Banner } from '../ui/Banner';
import { IconButton } from '../ui/Button';
import { ContentCard } from './ContentCard';
import { MobileDock } from './MobileDock';
import { canUseInAppCamera, MobileCamera } from './MobileCamera';
import { MobileHome } from './MobileHome';
import { TextSheet } from './TextSheet';

interface MobileAppProps {
  health: ReturnType<typeof useHealth>;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  /** No API key available (neither the user's nor the server's). */
  needsKey: boolean;
  onAddKey: () => void;
}

/**
 * Phone layout. The core flow is a single tap:
 * Scan → photo → text extracted → sent to AI → answer appears (and can be read aloud),
 * with follow-ups one tap away in the bottom bar.
 */
export function MobileApp({ health, isDark, onToggleTheme, onOpenSettings, needsKey, onAddKey }: MobileAppProps) {
  const { state, dispatch, activeSession: session } = useSessionStore();
  const images = state.images[session.id] ?? [];
  const extracting = images.some((i) => i.status === 'extracting');
  const { addAndExtract, retry } = useExtraction();
  const chat = useChat(session);
  const prefs = usePreferences();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [textOpen, setTextOpen] = useState(false);
  const [pickProblems, setPickProblems] = useState<string[]>([]);
  const [cameraOpen, setCameraOpen] = useState(false);

  /** Session flag (saved, so it survives a reload): answer automatically once the text reaches the AI. */
  const autoAskWaiting = Boolean(session.pendingAutoAsk);
  const armAutoAsk = (sessionId: string) => {
    if (session.messages.length === 0 && AUTO_ACTIONS[prefs.autoAction].prompt) {
      dispatch({ type: 'SET_AUTO_ASK', id: sessionId, value: true });
    }
  };

  const hasContent = Boolean(session.text.trim()) || images.length > 0;
  const suggestions = useMemo(() => getSuggestions(session.aiContext ?? ''), [session.aiContext]);

  /* ---------------- scanning ---------------- */

  const startExtraction = (files: { blob: Blob; name: string }[]) => {
    armAutoAsk(session.id);
    if (session.mode === 'home') dispatch({ type: 'SET_MODE', id: session.id, mode: 'book' });
    addAndExtract(session.id, files, 'document', { autoSend: true });
  };

  const pickFromPhone = async (camera: boolean) => {
    setCameraOpen(false);
    const files = await pickImages({ camera, multiple: !camera });
    if (files.length === 0) return;
    const { accepted, problems } = await prepareFiles(files);
    setPickProblems(problems);
    if (accepted.length) startExtraction(accepted);
  };

  /** Camera button: the in-app camera when allowed (keeps the page alive), else the phone's camera app. */
  const scan = () => {
    setPickProblems([]);
    if (needsKey) return onAddKey(); // ask for a key first instead of failing after the photo
    if (canUseInAppCamera()) setCameraOpen(true);
    else pickFromPhone(true);
  };

  const retryImage = (img: CapturedImage) => {
    armAutoAsk(session.id);
    retry(session.id, img, { autoSend: true });
  };

  // Ask the automatic question as soon as the scanned text has reached the AI.
  useEffect(() => {
    if (!autoAskWaiting || !state.imagesHydrated) return;
    if (extracting || chat.pending) return;
    dispatch({ type: 'SET_AUTO_ASK', id: session.id, value: false });
    const prompt = AUTO_ACTIONS[prefs.autoAction].prompt;
    // No aiContext means extraction found no text: nothing to ask about.
    if (prompt && session.aiContext && session.messages.length === 0) chat.send(prompt);
  }, [autoAskWaiting, state.imagesHydrated, session.id, session.aiContext, session.messages.length, extracting, chat, prefs.autoAction, dispatch]);

  // A question that never got its answer (page reloaded mid-request): ask again, once.
  const resumedRef = useRef(new Set<string>());
  useEffect(() => {
    if (resumedRef.current.has(session.id)) return;
    resumedRef.current.add(session.id);
    const lastMsg = session.messages[session.messages.length - 1];
    if (lastMsg?.role === 'user' && !chat.pending && session.aiContext) chat.resendLast();
  }, [session.id, session.messages, session.aiContext, chat]);

  /* ---------------- answers: scroll + read aloud ---------------- */

  const scrollRef = useRef<HTMLDivElement>(null);
  const lastAnswerRef = useRef<HTMLDivElement>(null);
  const mountedAt = useRef(Date.now());
  const last = session.messages[session.messages.length - 1];

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (last?.role === 'assistant' && lastAnswerRef.current) {
      // Show a new answer from its first line, so it can be read without scrolling back up.
      el.scrollTo({ top: lastAnswerRef.current.offsetTop - 12, behavior: 'smooth' });
    } else {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [last?.id, chat.pending, extracting, last?.role]);

  useEffect(() => {
    if (!prefs.autoRead || !last || last.role !== 'assistant' || last.isError) return;
    if (last.createdAt < mountedAt.current) return; // don't read old answers when reopening a session
    speak(last.id, last.content);
  }, [last, prefs.autoRead]);

  /* ---------------- render ---------------- */

  const thinking = !(extracting && !session.text.trim()) && (chat.pending || Boolean(autoAskWaiting && session.aiContext));
  const thinkingSeconds = useElapsed(thinking);
  const statusLabel = thinking ? waitingMessage('Thinking…', thinkingSeconds) : null;

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex h-14 shrink-0 items-center gap-1 border-b border-zinc-200 px-2 pt-[env(safe-area-inset-top)] dark:border-zinc-800/80">
        <IconButton label="Menu" onClick={() => setDrawerOpen(true)} className="size-11">
          <Menu className="size-5" />
        </IconButton>
        <span className="min-w-0 flex-1 truncate text-center text-[15px] font-semibold">
          {hasContent ? session.title : 'Lumen'}
        </span>
        <IconButton
          label="New scan"
          onClick={() => dispatch({ type: 'NEW_SESSION' })}
          className="size-11"
          disabled={!hasContent && session.messages.length === 0}
        >
          <Plus className="size-5" />
        </IconButton>
      </header>

      <div ref={scrollRef} className="scrollbar-thin relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {(health.error || needsKey) && (
          <div className="px-4 pt-3">
            {health.error ? (
              <Banner tone="error">Can't reach the server. Check that it's running.</Banner>
            ) : (
              <Banner
                tone="warning"
                action={
                  <button type="button" onClick={onAddKey} className="h-8 shrink-0 cursor-pointer rounded-lg bg-indigo-600 px-3 text-[13px] font-medium text-white">
                    Add key
                  </button>
                }
              >
                Add your Gemini API key to start.
              </Banner>
            )}
          </div>
        )}
        {pickProblems.length > 0 && (
          <div className="px-4 pt-3">
            <Banner tone="error">{pickProblems.join(' ')}</Banner>
          </div>
        )}

        {!hasContent ? (
          <MobileHome onScan={scan} onUpload={() => pickFromPhone(false)} onPaste={() => setTextOpen(true)} />
        ) : (
          <div className="space-y-5 px-4 pt-4 pb-6">
            <ContentCard
              session={session}
              images={images}
              onAddPage={scan}
              onOpenText={() => setTextOpen(true)}
              onRetry={retryImage}
            />

            {session.messages.map((m) => (
              <div key={m.id} ref={m.id === last?.id && m.role === 'assistant' ? lastAnswerRef : undefined}>
                <ChatMessageItem message={m} onRetry={chat.retry} />
              </div>
            ))}
            {statusLabel && <TypingIndicator label={statusLabel} />}

            {session.aiContext && session.messages.length === 0 && !chat.pending && !extracting && !autoAskWaiting && (
              <p className="px-1 text-center text-sm text-zinc-500">Tap a suggestion below or type a question.</p>
            )}
          </div>
        )}
      </div>

      {hasContent && (
        <MobileDock
          suggestions={suggestions}
          onAsk={(q) => chat.send(q)}
          onScan={scan}
          canAsk={Boolean(session.aiContext)}
          busy={chat.pending}
        />
      )}

      {drawerOpen && (
        <div className="fixed inset-0 z-40">
          <div className="absolute inset-0 bg-zinc-950/40" onClick={() => setDrawerOpen(false)} />
          <div className="relative h-full w-72 max-w-[85vw] animate-fade-in bg-white pt-[env(safe-area-inset-top)] shadow-xl dark:bg-zinc-950 [&>aside]:w-full">
            <Sidebar
              hideModes
              onNavigate={() => setDrawerOpen(false)}
              onOpenSettings={() => {
                setDrawerOpen(false);
                onOpenSettings();
              }}
              isDark={isDark}
              onToggleTheme={onToggleTheme}
            />
          </div>
        </div>
      )}

      <MobileCamera
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(blob) => startExtraction([{ blob, name: `page-${images.length + 1}.jpg` }])}
        onUseNativePicker={() => pickFromPhone(false)}
      />

      <TextSheet
        open={textOpen}
        title={session.text.trim() ? 'Extracted text' : 'Paste text'}
        initialText={session.text}
        onClose={() => setTextOpen(false)}
        onSave={(text) => {
          armAutoAsk(session.id);
          dispatch({ type: 'SET_TEXT', id: session.id, text });
          dispatch({ type: 'SEND_TO_AI', id: session.id });
          setTextOpen(false);
        }}
      />
    </div>
  );
}
