import { router } from 'expo-router';
import MessagesSquare from 'lucide-react-native/icons/messages-square';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SessionRow } from '@/components/common/SessionRow';
import { StatusBanner } from '@/components/common/StatusBanner';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useSessionStore } from '@/store/SessionContext';
import { useTheme } from '@/theme/ThemeProvider';
import type { Session } from '@/types';

export default function SessionsTab() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useSessionStore();

  const confirmDelete = (s: Session) =>
    Alert.alert('Delete this session?', `“${s.title}”: its text, chat and photos will be removed from this phone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => dispatch({ type: 'DELETE_SESSION', id: s.id }) },
    ]);

  return (
    <FlatList
      data={state.sessions}
      keyExtractor={(s) => s.id}
      renderItem={({ item }) => <SessionRow session={item} onDelete={() => confirmDelete(item)} />}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 20 }]}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text size={26} weight="semibold" accessibilityRole="header">
            Sessions
          </Text>
          <StatusBanner />
        </View>
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <MessagesSquare size={32} color={colors.textMuted} />
          <Text weight="medium">No sessions yet</Text>
          <Text size={14} color={colors.textMuted} style={styles.center}>
            Every page you scan is saved here with its text and chat.
          </Text>
          <Button title="Scan a page" variant="primary" onPress={() => router.navigate('/')} />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 24, gap: 10 },
  header: { gap: 16, marginBottom: 6 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 48 },
  center: { textAlign: 'center', maxWidth: 280, marginBottom: 6 },
});
