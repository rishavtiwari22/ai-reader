import { AlertCircle, RotateCw, Sparkles } from 'lucide-react';
import { memo } from 'react';
import type { ChatMessage } from '../../types';
import { CopyButton } from '../ui/CopyButton';
import { Markdown } from '../ui/Markdown';
import { SpeakButton } from '../ui/SpeakButton';

export const ChatMessageItem = memo(function ChatMessageItem({
  message,
  onRetry,
}: {
  message: ChatMessage;
  onRetry?: (id: string) => void;
}) {
  if (message.role === 'user') {
    return (
      <div className="flex animate-fade-in justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-zinc-100 px-3.5 py-2 text-sm leading-6 whitespace-pre-wrap dark:bg-zinc-800">
          {message.content}
        </div>
      </div>
    );
  }

  if (message.isError) {
    return (
      <div className="flex animate-fade-in items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
        <AlertCircle className="mt-0.5 size-4 shrink-0" />
        <p className="flex-1">{message.content}</p>
        {onRetry && (
          <button
            type="button"
            onClick={() => onRetry(message.id)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium hover:bg-red-100 dark:hover:bg-red-500/20"
          >
            <RotateCw className="size-3" /> Retry
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="group flex animate-fade-in gap-3">
      <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
        <Sparkles className="size-3.5" />
      </div>
      <div className="min-w-0 flex-1">
        <Markdown>{message.content}</Markdown>
        <div className="mt-1 -ml-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 max-md:opacity-100">
          <CopyButton text={message.content} className="max-md:h-9 max-md:px-3 max-md:text-[13px]" />
          <SpeakButton id={message.id} text={message.content} />
        </div>
      </div>
    </div>
  );
});

export function TypingIndicator({ label }: { label?: string }) {
  return (
    <div className="flex gap-3" aria-live="polite" aria-label="AI is thinking">
      <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
        <Sparkles className="size-3.5" />
      </div>
      <div className="flex items-center gap-1 py-2">
        {[0, 150, 300].map((d) => (
          <span key={d} className="size-1.5 animate-bounce rounded-full bg-zinc-400" style={{ animationDelay: `${d}ms` }} />
        ))}
        {label && <span className="ml-2 text-sm text-zinc-500">{label}</span>}
      </div>
    </div>
  );
}
