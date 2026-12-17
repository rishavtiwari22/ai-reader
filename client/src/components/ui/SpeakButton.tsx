import { Loader2, Square, Volume2 } from 'lucide-react';
import { isSpeechSupported, speak, stopSpeaking, useSpeechState } from '../../utils/speech';

export function SpeakButton({ id, text }: { id: string; text: string }) {
  const speech = useSpeechState();
  if (!isSpeechSupported()) return null;
  const active = speech.id === id;
  const loading = active && speech.phase === 'loading';
  return (
    <button
      type="button"
      onClick={() => (active ? stopSpeaking() : speak(id, text))}
      title={loading ? 'Downloading the voice (first time only). Tap to cancel.' : undefined}
      className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 max-md:h-9 max-md:px-3 max-md:text-[13px] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
    >
      {loading ? (
        <Loader2 className="size-3.5 animate-spin text-indigo-500" />
      ) : active ? (
        <Square className="size-3.5 fill-current text-indigo-500" />
      ) : (
        <Volume2 className="size-3.5" />
      )}
      {loading ? 'Loading voice…' : active ? 'Stop' : 'Listen'}
    </button>
  );
}
