import { Alert, StyleSheet, Switch, View } from 'react-native';
import { MODEL } from '@/api/gemini';
import { AutoActionPicker } from '@/components/common/AutoActionPicker';
import { SectionTitle } from '@/components/common/SectionTitle';
import { TabScreen } from '@/components/common/TabScreen';
import { ApiKeyForm } from '@/components/settings/ApiKeyForm';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Text } from '@/components/ui/Text';
import { setPreferences, usePreferences } from '@/store/preferences';
import { useSessionStore } from '@/store/SessionContext';
import { setThemePreference, useThemePreference, type ThemePreference } from '@/store/themePreference';
import { useTheme } from '@/theme/ThemeProvider';
import { TOUCH } from '@/theme/tokens';

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

export default function SettingsTab() {
  const { colors } = useTheme();
  const { state, dispatch } = useSessionStore();
  const { autoRead } = usePreferences();
  const theme = useThemePreference();
  const count = state.sessions.length;

  const confirmDeleteAll = () =>
    Alert.alert('Delete all sessions?', 'All text, chats, photos and PDFs will be removed from this phone. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete all', style: 'destructive', onPress: () => dispatch({ type: 'DELETE_ALL' }) },
    ]);

  return (
    <TabScreen title="Settings">
      <View>
        <SectionTitle>Your Gemini API key</SectionTitle>
        <ApiKeyForm />
      </View>

      <View>
        <SectionTitle>Appearance</SectionTitle>
        <View style={styles.chips}>
          {THEMES.map(({ value, label }) => (
            <Chip key={value} label={label} selected={theme === value} onPress={() => setThemePreference(value)} />
          ))}
        </View>
      </View>

      <AutoActionPicker />

      <View style={[styles.card, styles.row, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        <View style={styles.flex}>
          <Text weight="medium">Read answers aloud</Text>
          <Text size={14} color={colors.textMuted}>
            Speak each new answer automatically, with your phone&apos;s voice.
          </Text>
        </View>
        <Switch
          testID="auto-read"
          accessibilityLabel="Read answers aloud"
          value={autoRead}
          onValueChange={(value) => setPreferences({ autoRead: value })}
          trackColor={{ true: colors.accent, false: colors.border }}
          thumbColor="#ffffff"
          style={styles.switch}
        />
      </View>

      <View>
        <SectionTitle>AI model</SectionTitle>
        <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <Text weight="medium">Google Gemini</Text>
          <Text size={14} color={colors.textMuted}>
            {MODEL}. Photos, PDFs, text and questions go straight from this phone to Google, using your key.
          </Text>
        </View>
      </View>

      <View>
        <SectionTitle>Data</SectionTitle>
        <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <Text size={14} color={colors.textMuted}>
            {count === 0 ? 'No sessions saved on this phone.' : `${count} session${count === 1 ? '' : 's'} saved on this phone (text, chat, photos and PDFs).`}
          </Text>
          <Button testID="delete-all" title="Delete all sessions" variant="danger-ghost" disabled={count === 0} onPress={confirmDeleteAll} />
        </View>
      </View>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: { borderWidth: 1, borderRadius: 14, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  switch: { minHeight: TOUCH },
});
