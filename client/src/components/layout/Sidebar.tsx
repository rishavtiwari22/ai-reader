import { BookOpen, Monitor, Moon, Plus, Settings, Sun, Trash2, MessageSquareText, ScanText } from 'lucide-react';
import type { ReactNode } from 'react';
import { useSessionStore } from '../../store/SessionContext';
import { isEmptySession } from '../../store/sessionReducer';
import type { WorkspaceMode } from '../../types';
import { formatRelativeTime } from '../../utils/text';

interface SidebarProps {
  onOpenSettings: () => void;
  onNavigate?: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  /** Hide the Screen/Book mode links (phone layout has its own flow). */
  hideModes?: boolean;
}

export function Sidebar({ onOpenSettings, onNavigate, isDark, onToggleTheme, hideModes }: SidebarProps) {
  const { state, dispatch, activeSession } = useSessionStore();
  const history = state.sessions.filter((s) => !isEmptySession(s) || s.id === activeSession.id);

  const go = (mode: WorkspaceMode) => {
    dispatch({ type: 'SET_MODE', id: activeSession.id, mode });
    onNavigate?.();
  };

  return (
    <aside className="flex h-full w-64 flex-col border-r border-zinc-200 bg-zinc-50/80 dark:border-zinc-800/80 dark:bg-zinc-900/40">
      <div className="flex items-center gap-2.5 px-4 pt-4 pb-3">
        <div className="flex size-7 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
          <ScanText className="size-4" />
        </div>
        <div className="leading-tight">
          <div className="text-[15px] font-semibold tracking-tight">Lumen</div>
          <div className="text-[11px] text-zinc-500">AI screen & book reader</div>
        </div>
      </div>

      <div className="px-3">
        <button
          type="button"
          onClick={() => {
            dispatch({ type: 'NEW_SESSION' });
            onNavigate?.();
          }}
          className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium shadow-xs transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800"
        >
          <Plus className="size-4" />
          New session
          <kbd className="ml-auto hidden font-sans text-[11px] text-zinc-400 lg:inline">⌥N</kbd>
        </button>
      </div>

      <nav className={`mt-3 space-y-0.5 px-3 ${hideModes ? 'hidden' : ''}`}>
        <NavItem icon={<Monitor className="size-4" />} active={activeSession.mode === 'screen'} onClick={() => go('screen')}>
          Screen capture
        </NavItem>
        <NavItem icon={<BookOpen className="size-4" />} active={activeSession.mode === 'book'} onClick={() => go('book')}>
          Book scanner
        </NavItem>
      </nav>

      <div className="mt-5 px-5 pb-1.5 text-[11px] font-medium tracking-wide text-zinc-400 uppercase">Sessions</div>
      <div className="scrollbar-thin min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3 pb-3">
        {history.map((s) => {
          const active = s.id === activeSession.id;
          return (
            <div
              key={s.id}
              className={`group relative flex items-center rounded-lg transition-colors ${
                active ? 'bg-zinc-200/70 dark:bg-zinc-800' : 'hover:bg-zinc-100 dark:hover:bg-zinc-800/50'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  dispatch({ type: 'SELECT_SESSION', id: s.id });
                  onNavigate?.();
                }}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 px-2.5 py-2 text-left"
              >
                <SessionIcon mode={s.mode} hasChat={s.messages.length > 0} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium">{s.title}</span>
                  <span className="block text-[11px] text-zinc-500">{formatRelativeTime(s.updatedAt)}</span>
                </span>
              </button>
              <button
                type="button"
                aria-label={`Delete ${s.title}`}
                title="Delete session"
                onClick={() => dispatch({ type: 'DELETE_SESSION', id: s.id })}
                className="mr-1.5 hidden size-7 cursor-pointer items-center justify-center rounded-md text-zinc-400 group-hover:flex hover:bg-zinc-200 hover:text-red-600 focus-visible:flex dark:hover:bg-zinc-700"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-1 border-t border-zinc-200 p-3 dark:border-zinc-800/80">
        <NavItem icon={<Settings className="size-4" />} onClick={onOpenSettings} className="flex-1">
          Settings
        </NavItem>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          title={isDark ? 'Light theme' : 'Dark theme'}
          className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </button>
      </div>
    </aside>
  );
}

function NavItem({
  icon,
  active,
  onClick,
  children,
  className = '',
}: {
  icon: ReactNode;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors ${
        active
          ? 'bg-white font-medium text-zinc-900 shadow-xs ring-1 ring-zinc-200 dark:bg-zinc-800 dark:text-zinc-50 dark:ring-zinc-700'
          : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-100'
      } ${className}`}
    >
      {icon}
      {children}
    </button>
  );
}

function SessionIcon({ mode, hasChat }: { mode: WorkspaceMode; hasChat: boolean }) {
  const Icon = hasChat ? MessageSquareText : mode === 'screen' ? Monitor : mode === 'book' ? BookOpen : ScanText;
  return <Icon className="size-4 shrink-0 text-zinc-400" />;
}
