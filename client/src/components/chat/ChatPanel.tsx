import { Eraser, FileText, MessageSquareDashed, X } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { useChat } from '../../hooks/useChat';
import { useSessionStore } from '../../store/SessionContext';
import { countWords } from '../../utils/text';
import { Banner } from '../ui/Banner';
import { Button, IconButton } from '../ui/Button';
import { ChatInput } from './ChatInput';
import { ChatMessageItem, TypingIndicator } from './ChatMessageItem';
import { SuggestedQuestions } from './SuggestedQuestions';
import { getSuggestions } from './suggestions';

export function ChatPanel({ onClose, aiReady }: { onClose?: () => void; aiReady: boolean }) {
  const { activeSession: session } = useSessionStore();
  const { messages, pending, send, retry, clear } = useChat(session);
  const scrollRef = useRef<HTMLDivElement>(null);
  const context = session.aiContext;
  const suggestions = useMemo(() => getSuggestions(context ?? ''), [context]);
  const stale = context !== null && context !== session.text.trim();

  // Keep the newest message in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages.length, pending, session.id]);

  return (
    <div className="flex h-full flex-col bg-white dark:bg-zinc-950">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-zinc-200 px-4 dark:border-zinc-800/80">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold">AI assistant</h2>
          {context ? (
            <p className="flex items-center gap-1 truncate text-[11px] text-zinc-500">
              <FileText className="size-3" /> Answering from {countWords(context).toLocaleString()} words of captured content
            </p>
          ) : (
            <p className="text-[11px] text-zinc-500">Waiting for content</p>
          )}
        </div>
        {messages.length > 0 && (
          <Button size="sm" variant="ghost" icon={<Eraser className="size-3.5" />} onClick={clear} disabled={pending}>
            Clear chat
          </Button>
        )}
        {onClose && (
          <IconButton label="Close chat" onClick={onClose}>
            <X className="size-4" />
          </IconButton>
        )}
      </header>

      <div ref={scrollRef} className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-4 py-5">
        {!context ? (
          <EmptyState />
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col justify-end gap-4">
            <div>
              <h3 className="text-[15px] font-semibold tracking-tight">Ask anything about your content</h3>
              <p className="mt-1 text-[13px] text-zinc-500">
                Answers come only from what you captured. If something isn't there, the assistant will say so.
              </p>
            </div>
            <SuggestedQuestions suggestions={suggestions} onPick={send} disabled={pending || !aiReady} />
          </div>
        ) : (
          <div className="space-y-5">
            {messages.map((m) => (
              <ChatMessageItem key={m.id} message={m} onRetry={retry} />
            ))}
            {pending && <TypingIndicator />}
          </div>
        )}
      </div>

      <div className="shrink-0 space-y-2 px-4 pt-2 pb-4">
        {stale && (
          <Banner tone="info">The text was edited after sending. Click “Update AI context” to use the new version.</Banner>
        )}
        {context && messages.length > 0 && !pending && (
          <SuggestedQuestions compact suggestions={suggestions.slice(0, 4)} onPick={send} disabled={!aiReady} />
        )}
        <ChatInput
          onSend={send}
          disabled={!context || pending || !aiReady}
          placeholder={context ? 'Ask a question about the content…' : 'Send content to AI to start chatting'}
        />
        <p className="text-center text-[11px] text-zinc-400">AI can make mistakes. Check important details against the source.</p>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-zinc-100 dark:bg-zinc-900">
        <MessageSquareDashed className="size-5 text-zinc-400" />
      </div>
      <h3 className="mt-4 text-sm font-medium">No content yet</h3>
      <p className="mt-1 max-w-60 text-[13px] text-zinc-500">
        Capture your screen or scan a page, review the extracted text, then press <strong>Send to AI</strong>.
      </p>
    </div>
  );
}
