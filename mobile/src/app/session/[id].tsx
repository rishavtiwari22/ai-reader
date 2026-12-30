import { router, useLocalSearchParams } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import Eraser from 'lucide-react-native/icons/eraser';
import { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { ScreenHeader } from '@/components/common/ScreenHeader';
import { StatusBanner } from '@/components/common/StatusBanner';
import { ContentCard } from '@/components/session/ContentCard';
import { Dock } from '@/components/session/Dock';
import { MessageItem, ThinkingItem } from '@/components/session/MessageItem';
import { PagePreview } from '@/components/session/PagePreview';
import { getSuggestions } from '@/components/session/suggestions';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { useAddPages } from '@/hooks/useAddPages';
import { useChat } from '@/hooks/useChat';
import { useElapsed, waitingMessage } from '@/hooks/useElapsed';
import { useExtraction } from '@/hooks/useExtraction';
import { AUTO_ACTIONS, usePreferences } from '@/store/preferences';
import { useSessionStore } from '@/store/SessionContext';
import { useTheme } from '@/theme/ThemeProvider';
import type { Session } from '@/types';
import { speak, stopSpeaking } from '@/utils/speech';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useSessionStore();
  const session = state.sessions.find((s) => s.id === id);
  if (!session) {
    return (
      <View style={styles.missing}>
        <Text weight="medium">This session was deleted.</Text>
        <Button title="Go back" onPress={goBack} />
      </View>
    );
  }
  return <SessionView key={session.id} session={session} />;
}

/** The pages, their text, the chat about them, and the question box. */
function SessionView({ session }: { session: Session }) {
  const { colors } = useTheme();
  const { dispatch } = useSessionStore();
  const { openCamera, pickPdf, problems } = useAddPages(session.id);
  const { retry: retryPages } = useExtraction();
  const { pending, send, retry, resendLast } = useChat(session);
  const { autoAction, autoRead } = usePreferences();
  const [previewId, setPreviewId] = useState<string | null>(null);

  const { messages, aiContext, images } = session;
  const extracting = images.some((i) => i.status === 'extracting');
  const autoAsk = Boolean(session.pendingAutoAsk);
  const last = messages[messages.length - 1];

  // Ask the automatic question as soon as the scanned text has reached the AI.
  useEffect(() => {
    if (!autoAsk || extracting || pending) return;
    dispatch({ type: 'SET_AUTO_ASK', id: session.id, value: false });
    const { prompt } = AUTO_ACTIONS[autoAction];
    if (prompt && aiContext && messages.length === 0) send(prompt); // no aiContext: no text was found
  }, [autoAsk, extracting, pending, autoAction, aiContext, messages.length, send, dispatch, session.id]);

  // A question left without an answer (the app was closed meanwhile): ask it again, once.
  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current) return;
    resumed.current = true;
    resendLast();
  }, [resendLast]);

  // Show a new answer from its first line; otherwise follow the newest item.
  const scroll = useRef<ScrollViewInstance>(null);
  const scrolledTo = useRef(last?.id);
  const onLastLayout = (y: number) => {
    if (!last || scrolledTo.current === last.id) return;
    scrolledTo.current = last.id;
    if (last.role === 'assistant') scroll.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
    else scroll.current?.scrollToEnd({ animated: true });
  };

  // Read new answers aloud when that is turned on, and go quiet when leaving the session.
  const [openedAt] = useState(() => Date.now());
  const readId = useRef<string | null>(null);
  useEffect(() => {
    if (!last || last.role !== 'assistant' || last.isError || last.createdAt < openedAt || readId.current === last.id) return;
    readId.current = last.id; // also when reading is off, so turning it on doesn't read an old answer
    if (autoRead) speak(last.id, last.content);
  }, [last, autoRead, openedAt]);
  useEffect(() => () => stopSpeaking(), []);

  const thinking = pending || (autoAsk && !extracting && Boolean(aiContext));
  const seconds = useElapsed(thinking);

  const confirmClear = () =>
    Alert.alert('Clear this chat?', 'The questions and answers will be removed. The page text stays.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: () => dispatch({ type: 'CLEAR_CHAT', id: session.id }) },
    ]);

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <ScreenHeader
        title={session.title}
        left={<IconButton testID="back" icon={ArrowLeft} label="Back" onPress={goBack} />}
        right={messages.length > 0 && !pending ? <IconButton testID="clear-chat" icon={Eraser} label="Clear chat" onPress={confirmClear} /> : null}
      />
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <StatusBanner />
        {problems.length > 0 && <Banner tone="error" message={problems.join(' ')} />}
        <ContentCard
          session={session}
          onAddPage={openCamera}
          onAddPdf={pickPdf}
          onOpenText={() => router.push({ pathname: '/text-editor', params: { sessionId: session.id } })}
          onOpenPage={(img) => setPreviewId(img.id)}
          onRetry={(failed) => retryPages(session.id, failed)}
        />
        {messages.map((m) => (
          <View key={m.id} onLayout={m.id === last?.id ? (e) => onLastLayout(e.nativeEvent.layout.y) : undefined}>
            <MessageItem message={m} onRetry={retry} />
          </View>
        ))}
        {thinking && <ThinkingItem label={waitingMessage('Thinking…', seconds)} />}
        {aiContext && messages.length === 0 && !thinking && !extracting ? (
          <Text size={14} color={colors.textMuted} style={styles.hint}>
            Tap a suggestion below or type a question.
          </Text>
        ) : null}
        {messages.length > 0 && (
          <Text size={12} color={colors.textMuted} style={styles.hint}>
            AI can make mistakes. Check important details against the page.
          </Text>
        )}
      </ScrollView>
      <Dock suggestions={getSuggestions(aiContext ?? '')} onAsk={send} onScan={openCamera} canAsk={Boolean(aiContext)} busy={thinking} />
      <PagePreview
        image={images.find((img) => img.id === previewId) ?? null}
        onClose={() => setPreviewId(null)}
        onRemove={(img) => dispatch({ type: 'REMOVE_IMAGE', id: session.id, imageId: img.id })}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  content: { padding: 16, paddingBottom: 24, gap: 20 },
  hint: { textAlign: 'center' },
});
