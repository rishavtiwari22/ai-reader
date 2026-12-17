import { ArrowRight, BookOpen, Monitor } from 'lucide-react';
import type { ReactNode } from 'react';
import type { WorkspaceMode } from '../../types';

export function StartScreen({ onSelect }: { onSelect: (mode: WorkspaceMode) => void }) {
  return (
    <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center px-6 py-12">
      <div className="mb-10 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">What do you want to read?</h1>
        <p className="mx-auto mt-3 max-w-md text-[15px] text-zinc-500 text-balance">
          Capture anything on your screen or scan a book page. Lumen pulls out the text and lets you ask questions about it.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <OptionCard
          icon={<Monitor className="size-6" />}
          title="Capture laptop screen"
          description="Share a screen, window or browser tab and grab its text in one click."
          accent="from-indigo-500/15 to-sky-500/10"
          onClick={() => onSelect('screen')}
        />
        <OptionCard
          icon={<BookOpen className="size-6" />}
          title="Scan book / upload image"
          description="Snap pages with your camera or upload JPG, PNG or WEBP images of notes and documents."
          accent="from-emerald-500/15 to-teal-500/10"
          onClick={() => onSelect('book')}
        />
      </div>
      <ol className="mx-auto mt-10 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[13px] text-zinc-500">
        {['Capture', 'Review text', 'Send to AI', 'Ask anything'].map((step, i) => (
          <li key={step} className="flex items-center gap-3">
            {i > 0 && <span className="h-px w-5 bg-zinc-300 dark:bg-zinc-700" />}
            <span className="flex size-5 items-center justify-center rounded-full bg-zinc-100 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              {i + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
    </div>
  );
}

function OptionCard({
  icon,
  title,
  description,
  accent,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  accent: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white p-6 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-lg dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
    >
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity group-hover:opacity-100 ${accent}`} />
      <div className="relative flex size-12 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
        {icon}
      </div>
      <h2 className="relative mt-5 text-lg font-semibold tracking-tight">{title}</h2>
      <p className="relative mt-1.5 text-sm leading-6 text-zinc-500">{description}</p>
      <span className="relative mt-5 inline-flex items-center gap-1 text-sm font-medium text-indigo-600 dark:text-indigo-400">
        Get started <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </button>
  );
}
