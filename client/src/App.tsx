import { Menu, MessageSquare } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ChatPanel } from './components/chat/ChatPanel';
import { Sidebar } from './components/layout/Sidebar';
import { ApiKeyModal } from './components/settings/ApiKeyModal';
import { SettingsModal } from './components/settings/SettingsModal';
import { Banner } from './components/ui/Banner';
import { Button, IconButton } from './components/ui/Button';
import { Workspace } from './components/workspace/Workspace';
import { MobileApp } from './components/mobile/MobileApp';
import { useHealth } from './hooks/useHealth';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useResumeInterrupted } from './hooks/useResumeInterrupted';
import { useTheme } from './hooks/useTheme';
import { useSessionStore } from './store/SessionContext';
import { getApiKey, useApiKey } from './store/apiKey';

const KEY_PROMPT_DISMISSED = 'reader.keyPromptDismissed';

export default function App() {
  const { dispatch, activeSession, state } = useSessionStore();
  const theme = useTheme();
  const health = useHealth();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false); // mobile drawer
  const [chatOpen, setChatOpen] = useState(false); // below the xl breakpoint

  const isPhone = useMediaQuery('(max-width: 767px)');
  const userKey = useApiKey();
  /** No key of the user's own and none on the server: nothing AI-related can work yet. */
  const needsKey = !userKey && health.health?.geminiConfigured === false;
  const aiReady = Boolean(userKey) || health.health?.geminiConfigured !== false;

  // Ask for the user's own key when the app opens (once per visit if they choose "not now").
  const [keyModalOpen, setKeyModalOpen] = useState(
    () => !getApiKey() && !sessionStorage.getItem(KEY_PROMPT_DISMISSED),
  );
  const closeKeyModal = () => {
    sessionStorage.setItem(KEY_PROMPT_DISMISSED, '1');
    setKeyModalOpen(false);
  };
  const openKeyModal = () => setKeyModalOpen(true);
  useResumeInterrupted(isPhone);
  const chatPending = Boolean(state.chatPending[activeSession.id]);

  // Alt/Option + N starts a new session.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.code === 'KeyN') {
        e.preventDefault();
        dispatch({ type: 'NEW_SESSION' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dispatch]);

  const openChatIfNarrow = () => {
    if (!window.matchMedia('(min-width: 1280px)').matches) setChatOpen(true);
  };

  const settingsModal = (
    <>
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={theme.preference}
        onThemeChange={theme.setPreference}
        health={health}
      />
      <ApiKeyModal open={keyModalOpen && !settingsOpen} onClose={closeKeyModal} optional={health.health?.geminiConfigured === true} />
    </>
  );

  if (isPhone) {
    return (
      <>
        <MobileApp
          health={health}
          isDark={theme.isDark}
          onToggleTheme={theme.toggle}
          onOpenSettings={() => setSettingsOpen(true)}
          needsKey={needsKey}
          onAddKey={openKeyModal}
        />
        {settingsModal}
      </>
    );
  }

  return (
    <div className="flex h-dvh overflow-hidden">
      {/* Sidebar: static on desktop, drawer on mobile */}
      <div className="hidden md:block">
        <Sidebar onOpenSettings={() => setSettingsOpen(true)} isDark={theme.isDark} onToggleTheme={theme.toggle} />
      </div>
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-zinc-950/40" onClick={() => setSidebarOpen(false)} />
          <div className="relative h-full w-64 animate-fade-in bg-white shadow-xl dark:bg-zinc-950">
            <Sidebar
              onOpenSettings={() => {
                setSidebarOpen(false);
                setSettingsOpen(true);
              }}
              onNavigate={() => setSidebarOpen(false)}
              isDark={theme.isDark}
              onToggleTheme={theme.toggle}
            />
          </div>
        </div>
      )}

      <main className="flex min-w-0 flex-1 flex-col">
        {/* Top bar (mobile / tablet) */}
        <div className="flex h-14 shrink-0 items-center gap-2 border-b border-zinc-200 px-3 xl:hidden dark:border-zinc-800/80">
          <IconButton label="Open menu" onClick={() => setSidebarOpen(true)} className="md:hidden">
            <Menu className="size-5" />
          </IconButton>
          <span className="truncate text-sm font-medium md:pl-2">{activeSession.title}</span>
          <Button
            size="sm"
            className="ml-auto"
            icon={<MessageSquare className="size-4" />}
            loading={chatPending}
            onClick={() => setChatOpen(true)}
          >
            Chat
            {activeSession.messages.length > 0 && (
              <span className="rounded-full bg-zinc-100 px-1.5 text-[11px] tabular-nums dark:bg-zinc-800">
                {activeSession.messages.length}
              </span>
            )}
          </Button>
        </div>

        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto">
          {(health.error || needsKey) && (
            <div className="mx-auto max-w-4xl px-4 pt-4 sm:px-8">
              {health.error ? (
                <Banner tone="error" action={<Button size="sm" onClick={health.recheck}>Retry</Button>}>
                  Can't reach the backend. Start it with <code>npm run dev</code> in the <code>server</code> folder.
                </Banner>
              ) : (
                <Banner tone="warning" action={<Button size="sm" variant="primary" onClick={openKeyModal}>Add key</Button>}>
                  Add your Gemini API key to start reading pages and asking questions.
                </Banner>
              )}
            </div>
          )}
          <Workspace key={activeSession.id} onSentToAI={openChatIfNarrow} />
        </div>
      </main>

      {/* Chat: fixed column on wide screens, slide-over below xl */}
      <aside className="hidden w-[420px] shrink-0 border-l border-zinc-200 xl:block dark:border-zinc-800/80">
        <ChatPanel aiReady={aiReady} />
      </aside>
      {chatOpen && (
        <div className="fixed inset-0 z-40 xl:hidden">
          <div className="absolute inset-0 bg-zinc-950/40" onClick={() => setChatOpen(false)} />
          <div className="absolute inset-y-0 right-0 w-full max-w-md animate-fade-in border-l border-zinc-200 shadow-2xl dark:border-zinc-800">
            <ChatPanel aiReady={aiReady} onClose={() => setChatOpen(false)} />
          </div>
        </div>
      )}

      {settingsModal}
    </div>
  );
}
