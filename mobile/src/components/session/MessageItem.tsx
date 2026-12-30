import Flag from 'lucide-react-native/icons/flag';
import Sparkles from 'lucide-react-native/icons/sparkles';
import Square from 'lucide-react-native/icons/square';
import Volume2 from 'lucide-react-native/icons/volume-2';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { ActionButton } from '@/components/ui/ActionButton';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { CopyButton } from '@/components/ui/CopyButton';
import { Markdown } from '@/components/ui/Markdown';
import { Text } from '@/components/ui/Text';
import { SUPPORT_EMAIL } from '@/config/env';
import { useTheme } from '@/theme/ThemeProvider';
import type { ChatMessage } from '@/types';
import { reportAnswer } from '@/utils/report';
import { speak, stopSpeaking, useSpeakingId } from '@/utils/speech';

export function MessageItem({ message, onRetry }: { message: ChatMessage; onRetry: (id: string) => void }) {
  const { colors } = useTheme();
  const speaking = useSpeakingId() === message.id;

  if (message.role === 'user') {
    return (
      <View style={[styles.question, { backgroundColor: colors.pressed }]}>
        <Text selectable>{message.content}</Text>
      </View>
    );
  }
  if (message.isError) {
    return <Banner tone="error" message={message.content} action={<Button testID="retry-answer" title="Try again" onPress={() => onRetry(message.id)} />} />;
  }
  return (
    <View style={styles.answer}>
      <Avatar />
      <View style={styles.flex}>
        <Markdown>{message.content}</Markdown>
        <View style={styles.actions}>
          <CopyButton text={message.content} />
          <ActionButton
            testID="listen"
            icon={speaking ? Square : Volume2}
            color={speaking ? colors.accentText : undefined}
            title={speaking ? 'Stop' : 'Listen'}
            onPress={() => (speaking ? stopSpeaking() : speak(message.id, message.content))}
          />
          {SUPPORT_EMAIL ? <ActionButton testID="report" icon={Flag} title="Report" onPress={() => reportAnswer(message.content)} /> : null}
        </View>
      </View>
    </View>
  );
}

export function ThinkingItem({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.answer, styles.thinking]} accessibilityLiveRegion="polite">
      <Avatar />
      <ActivityIndicator size="small" color={colors.textMuted} />
      <Text size={14} color={colors.textMuted} style={styles.flex}>
        {label}
      </Text>
    </View>
  );
}

function Avatar() {
  const { colors } = useTheme();
  return (
    <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
      <Sparkles size={14} color={colors.onAccent} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  question: { alignSelf: 'flex-end', maxWidth: '85%', borderRadius: 18, borderBottomRightRadius: 6, paddingHorizontal: 14, paddingVertical: 9 },
  answer: { flexDirection: 'row', gap: 10 },
  thinking: { alignItems: 'center' },
  avatar: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', marginLeft: -10, marginTop: 2 },
});
