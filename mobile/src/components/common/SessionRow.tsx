import { router } from 'expo-router';
import FileText from 'lucide-react-native/icons/file-text';
import MessageSquareText from 'lucide-react-native/icons/message-square-text';
import Trash2 from 'lucide-react-native/icons/trash-2';
import { Pressable, StyleSheet, View } from 'react-native';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import type { Session } from '@/types';
import { formatRelativeTime } from '@/utils/text';

export function SessionRow({ session, onDelete }: { session: Session; onDelete?: () => void }) {
  const { colors } = useTheme();
  const Icon = session.messages.length ? MessageSquareText : FileText;
  const count = session.messages.length;
  return (
    <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Pressable
        onPress={() => router.push({ pathname: '/session/[id]', params: { id: session.id } })}
        accessibilityRole="button"
        style={({ pressed }) => [styles.main, pressed && { backgroundColor: colors.pressed }]}
      >
        <Icon size={20} color={colors.textMuted} />
        <View style={styles.flex}>
          <Text weight="medium" numberOfLines={1}>
            {session.title}
          </Text>
          <Text size={13} color={colors.textMuted}>
            {count} message{count === 1 ? '' : 's'} · {formatRelativeTime(session.updatedAt)}
          </Text>
        </View>
      </Pressable>
      {onDelete && <IconButton icon={Trash2} label={`Delete ${session.title}`} onPress={onDelete} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 14, overflow: 'hidden' },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  flex: { flex: 1 },
});
