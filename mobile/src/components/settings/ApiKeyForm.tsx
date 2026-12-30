import * as Clipboard from 'expo-clipboard';
import * as WebBrowser from 'expo-web-browser';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import ClipboardPaste from 'lucide-react-native/icons/clipboard-paste';
import ExternalLink from 'lucide-react-native/icons/external-link';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import { useState } from 'react';
import { Keyboard, StyleSheet, TextInput, View } from 'react-native';
import { verifyApiKey } from '@/api/gemini';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { maskKey, setApiKey, useApiKey } from '@/store/apiKey';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, TOUCH } from '@/theme/tokens';

const AI_STUDIO_URL = 'https://aistudio.google.com/apikey';

/** Add, check, replace or remove the user's own Gemini API key. */
export function ApiKeyForm({ onSaved }: { onSaved?: () => void }) {
  const { colors } = useTheme();
  const savedKey = useApiKey();
  const [replacing, setReplacing] = useState(false);
  const [value, setValue] = useState('');
  const [visible, setVisible] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Runs one step and shows its message if it fails. */
  const attempt = async (step: () => Promise<void>) => {
    setError(null);
    try {
      await step();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const paste = () =>
    attempt(async () => {
      const text = (await Clipboard.getStringAsync()).trim();
      if (!text) throw new Error('Nothing to paste yet. Copy your key first.');
      setValue(text);
    });

  const save = async () => {
    const key = value.trim();
    if (!key || checking) return;
    Keyboard.dismiss();
    setChecking(true);
    await attempt(async () => {
      await verifyApiKey(key);
      await setApiKey(key);
      setValue('');
      setVisible(false);
      setReplacing(false);
      onSaved?.();
    });
    setChecking(false);
  };

  const cancel = () => {
    setValue('');
    setError(null);
    setReplacing(false);
  };

  if (savedKey && !replacing) {
    return (
      <View style={styles.stack}>
        <View style={[styles.saved, { backgroundColor: colors.success.background, borderColor: colors.success.border }]}>
          <CircleCheck size={22} color={colors.success.icon} />
          <View style={styles.flex}>
            <Text size={14} weight="medium" color={colors.success.text}>
              Your key is saved on this device
            </Text>
            <Text size={13} weight="mono" color={colors.success.text}>
              {maskKey(savedKey)}
            </Text>
          </View>
        </View>
        {error && <Banner tone="error" message={error} />}
        <View style={styles.row}>
          <Button testID="replace-key" title="Replace key" onPress={() => setReplacing(true)} />
          <Button testID="remove-key" title="Remove key" variant="danger-ghost" onPress={() => attempt(() => setApiKey(null))} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.stack}>
      <View style={styles.steps}>
        <Text color={colors.textMuted}>1. Open Google AI Studio and sign in (it&apos;s free).</Text>
        <Text color={colors.textMuted}>
          2. Tap <Text weight="semibold">Create API key</Text> and copy it.
        </Text>
        <Text color={colors.textMuted}>3. Come back and paste it below.</Text>
      </View>

      <Button
        testID="open-ai-studio"
        title="Open Google AI Studio"
        icon={ExternalLink}
        onPress={() =>
          attempt(async () => {
            await WebBrowser.openBrowserAsync(AI_STUDIO_URL).catch(() => {
              throw new Error(`Couldn't open a browser. Go to ${AI_STUDIO_URL} instead.`);
            });
          })
        }
      />

      <View style={[styles.inputRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TextInput
          testID="key-input"
          value={value}
          onChangeText={setValue}
          onSubmitEditing={save}
          editable={!checking}
          secureTextEntry={!visible}
          placeholder="Paste your Gemini API key"
          placeholderTextColor={colors.placeholder}
          accessibilityLabel="Gemini API key"
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect={false}
          importantForAutofill="no"
          returnKeyType="done"
          style={[styles.input, { color: colors.text, fontFamily: value && visible ? fonts.mono : fonts.regular }]}
        />
        {value ? (
          <IconButton testID="toggle-key" icon={visible ? EyeOff : Eye} label={visible ? 'Hide key' : 'Show key'} onPress={() => setVisible((v) => !v)} />
        ) : (
          <IconButton testID="paste-key" icon={ClipboardPaste} label="Paste key" onPress={paste} />
        )}
      </View>

      {error && <Banner tone="error" message={error} />}

      <Button
        testID="save-key"
        title={checking ? 'Checking key…' : 'Save key'}
        variant="primary"
        loading={checking}
        disabled={!value.trim()}
        onPress={save}
      />
      {savedKey && <Button testID="cancel-replace" title="Cancel" variant="ghost" disabled={checking} onPress={cancel} />}

      <View style={styles.note}>
        <ShieldCheck size={16} color={colors.textMuted} style={styles.noteIcon} />
        <Text size={13} color={colors.textMuted} style={styles.flex}>
          Encrypted on this phone and sent only to Google Gemini. On a shared phone, remove it when you&apos;re done.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  flex: { flex: 1 },
  steps: { gap: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  saved: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, padding: 16 },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12, paddingLeft: 14 },
  input: { flex: 1, minHeight: TOUCH + 4, fontSize: 16, paddingVertical: 0 },
  note: { flexDirection: 'row', gap: 8 },
  noteIcon: { marginTop: 2 },
});
