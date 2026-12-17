import { CheckCircle2, Laptop, Moon, RefreshCw, Sun, Trash2, XCircle } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { ThemePreference } from '../../hooks/useTheme';
import type { useHealth } from '../../hooks/useHealth';
import { useSessionStore } from '../../store/SessionContext';
import { setPreferences, usePreferences } from '../../store/preferences';
import { isSpeechSupported, preloadNaturalVoice } from '../../utils/speech';

const VOICES = [
  { value: 'natural', label: 'Natural' },
  { value: 'device', label: 'Device (basic)' },
] as const;
import { AutoActionPicker } from '../mobile/AutoActionPicker';
import { ApiKeyForm } from './ApiKeyForm';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  theme: ThemePreference;
  onThemeChange: (t: ThemePreference) => void;
  health: ReturnType<typeof useHealth>;
}

const THEMES: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Laptop },
];

export function SettingsModal({ open, onClose, theme, onThemeChange, health }: SettingsModalProps) {
  const { state, dispatch } = useSessionStore();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const info = health.health;
  const prefs = usePreferences();

  return (
    <Modal open={open} onClose={onClose} title="Settings" className="max-w-lg max-h-[90dvh] overflow-y-auto">
      <div className="space-y-6 p-5">
        <Section title="Your Gemini API key">
          <ApiKeyForm />
        </Section>

        <Section title="Appearance">
          <div className="grid grid-cols-3 gap-2">
            {THEMES.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => onThemeChange(value)}
                aria-pressed={theme === value}
                className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border py-3 text-[13px] transition-colors ${
                  theme === value
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300'
                    : 'border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/60'
                }`}
              >
                <Icon className="size-4" />
                {label}
              </button>
            ))}
          </div>
        </Section>

        <Section title="Phone">
          <AutoActionPicker />
          {isSpeechSupported() && (
            <label className="mt-3 flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-zinc-200 px-4 py-3 text-[13px] dark:border-zinc-800">
              <span>
                <span className="block font-medium">Read answers aloud</span>
                <span className="text-zinc-500">Speak each new answer automatically.</span>
              </span>
              <input
                type="checkbox"
                checked={prefs.autoRead}
                onChange={(e) => setPreferences({ autoRead: e.target.checked })}
                className="size-5 accent-indigo-600"
              />
            </label>
          )}
          {isSpeechSupported() && (
            <div className="mt-3 rounded-xl border border-zinc-200 px-4 py-3 text-[13px] dark:border-zinc-800">
              <span className="block font-medium">Voice</span>
              <span className="text-zinc-500">
                Natural voice sounds human and works offline after a one-time download (about 70 MB, English only).
              </span>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {VOICES.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={prefs.voice === value}
                    onClick={() => {
                      setPreferences({ voice: value });
                      if (value === 'natural') preloadNaturalVoice();
                    }}
                    className={`cursor-pointer rounded-lg border py-2 transition-colors ${
                      prefs.voice === value
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300'
                        : 'border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/60'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </Section>

        <Section
          title="AI backend"
          action={
            <Button size="sm" variant="ghost" icon={<RefreshCw className="size-3.5" />} loading={health.checking} onClick={health.recheck}>
              Check
            </Button>
          }
        >
          <dl className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 text-[13px] dark:divide-zinc-800 dark:border-zinc-800">
            <Row label="Server">
              <Status ok={Boolean(info)} okText="Connected" failText={health.error ?? 'Unreachable'} />
            </Row>
            <Row label="Shared server key">
              {info ? (
                info.geminiConfigured ? (
                  <Status ok okText="Available (used if you add none)" failText="" />
                ) : (
                  <span className="text-zinc-500">None — add your own key above</span>
                )
              ) : (
                '—'
              )}
            </Row>
            <Row label="Extraction model">
              <code className="font-mono text-xs">{info?.models.extract ?? '—'}</code>
            </Row>
            <Row label="Chat model">
              <code className="font-mono text-xs">{info?.models.chat ?? '—'}</code>
            </Row>
            <Row label="Upload limits">
              {info ? `${info.limits.maxFiles} images · ${info.limits.maxFileSizeMB} MB each` : '—'}
            </Row>
          </dl>
          <p className="mt-2 text-xs text-zinc-500">
            Models are set on the server (<code>GEMINI_EXTRACT_MODEL</code>, <code>GEMINI_CHAT_MODEL</code>). A shared server key in{' '}
            <code>server/.env</code> never reaches this browser.
          </p>
        </Section>

        <Section title="Data">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-zinc-200 px-4 py-3 dark:border-zinc-800">
            <div className="text-[13px]">
              <div className="font-medium">Delete all sessions</div>
              <div className="text-zinc-500">
                {state.sessions.length} saved on this device (text, chat and captured images).
              </div>
            </div>
            {confirmDelete ? (
              <div className="flex gap-1.5">
                <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    dispatch({ type: 'DELETE_ALL' });
                    setConfirmDelete(false);
                    onClose();
                  }}
                >
                  Delete
                </Button>
              </div>
            ) : (
              <Button size="sm" icon={<Trash2 className="size-3.5" />} onClick={() => setConfirmDelete(true)}>
                Delete…
              </Button>
            )}
          </div>
        </Section>
      </div>
    </Modal>
  );
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[13px] font-medium text-zinc-500">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-2.5">
      <dt className="text-zinc-500">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

function Status({ ok, okText, failText }: { ok: boolean; okText: string; failText: string }) {
  return ok ? (
    <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
      <CheckCircle2 className="size-3.5" />
      {okText}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-red-600 dark:text-red-400">
      <XCircle className="size-3.5" />
      {failText}
    </span>
  );
}
