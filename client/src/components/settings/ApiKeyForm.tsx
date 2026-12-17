import { CheckCircle2, ClipboardPaste, ExternalLink, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { verifyApiKey } from '../../api/readerApi';
import { maskKey, setApiKey, useApiKey } from '../../store/apiKey';
import { Banner } from '../ui/Banner';
import { Button } from '../ui/Button';

const AI_STUDIO_URL = 'https://aistudio.google.com/apikey';

/** Add, verify, replace or remove the user's own Gemini API key. */
export function ApiKeyForm({ onSaved }: { onSaved?: () => void }) {
  const savedKey = useApiKey();
  const [editing, setEditing] = useState(!savedKey);
  const [value, setValue] = useState('');
  const [visible, setVisible] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setValue(text.trim());
    } catch {
      setError('Your browser blocked pasting. Long-press the box and choose Paste.');
    }
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const key = value.trim();
    if (!key) return;
    setChecking(true);
    setError(null);
    try {
      await verifyApiKey(key);
      setApiKey(key);
      setValue('');
      setEditing(false);
      onSaved?.();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setChecking(false);
    }
  };

  if (savedKey && !editing) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
          <CheckCircle2 className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="min-w-0 flex-1 text-[13px]">
            <div className="font-medium text-emerald-900 dark:text-emerald-200">Your key is saved on this device</div>
            <code className="font-mono text-xs text-emerald-800/80 dark:text-emerald-300/80">{maskKey(savedKey)}</code>
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => setEditing(true)}>
            Replace key
          </Button>
          <Button size="sm" variant="ghost" className="text-red-600 hover:text-red-700 dark:text-red-400" onClick={() => setApiKey(null)}>
            Remove key
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={save} className="space-y-3">
      <ol className="space-y-1.5 text-[13px] text-zinc-600 dark:text-zinc-400">
        <li>
          1.{' '}
          <a href={AI_STUDIO_URL} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 font-medium text-indigo-600 underline-offset-2 hover:underline dark:text-indigo-400">
            Open Google AI Studio <ExternalLink className="size-3" />
          </a>{' '}
          and sign in (it's free).
        </li>
        <li>2. Tap <strong>Create API key</strong> and copy it.</li>
        <li>3. Paste it below.</li>
      </ol>

      <div className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-white pr-1 pl-3 focus-within:border-indigo-400 dark:border-zinc-700 dark:bg-zinc-900">
        <KeyRound className="size-4 shrink-0 text-zinc-400" />
        <input
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste your Gemini API key"
          aria-label="Gemini API key"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="h-11 min-w-0 flex-1 bg-transparent font-mono text-base outline-none placeholder:font-sans placeholder:text-zinc-400 sm:text-sm"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide key' : 'Show key'}
          className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
        {!value && 'clipboard' in navigator && 'readText' in navigator.clipboard && (
          <button
            type="button"
            onClick={paste}
            className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <ClipboardPaste className="size-4" /> Paste
          </button>
        )}
      </div>

      {error && <Banner tone="error">{error}</Banner>}

      <div className="flex items-center gap-2">
        <Button type="submit" variant="primary" size="lg" loading={checking} disabled={!value.trim()} className="flex-1 sm:flex-none">
          {checking ? 'Checking key…' : 'Save key'}
        </Button>
        {savedKey && (
          <Button size="lg" variant="ghost" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        )}
      </div>

      <p className="flex items-start gap-1.5 text-xs text-zinc-500">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
        Saved only in this browser on this device. It's sent to this app's server just to talk to Gemini, and never stored there.
        On a shared device, remove it when you're done.
      </p>
    </form>
  );
}
