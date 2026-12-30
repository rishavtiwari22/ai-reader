import { router, useLocalSearchParams } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, StyleSheet, TextInput, View } from 'react-native';
import { ScreenHeader } from '@/components/common/ScreenHeader';
import { Button } from '@/components/ui/Button';
import { CopyButton } from '@/components/ui/CopyButton';
import { Text } from '@/components/ui/Text';
import { useBottomInset } from '@/hooks/useBottomInset';
import { useExtraction } from '@/hooks/useExtraction';
import { useSessionStore } from '@/store/SessionContext';
import { useTheme } from '@/theme/ThemeProvider';

/** Edits a session's text, or starts a new session from pasted text. Saving updates what the AI uses. */
export default function TextEditorScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId?: string }>();
  const { colors } = useTheme();
  const bottom = useBottomInset();
  const { state } = useSessionStore();
  const { setText } = useExtraction();
  const [initial] = useState(() => state.sessions.find((s) => s.id === sessionId)?.text ?? '');
  const [value, setValue] = useState(initial);
  const [leaving, setLeaving] = useState(false);
  const changed = value.trim() !== initial.trim();

  // The back button, back gesture and Cancel all ask before throwing edits away.
  const allowLeaving = usePreventRemove(changed && !leaving, ({ repeat }) => {
    const discard = () => {
      setLeaving(true);
      repeat();
    };
    Alert.alert('Discard your changes?', undefined, [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: discard },
    ]);
  });

  const save = () => {
    setLeaving(true);
    allowLeaving();
    const id = setText(value.trim(), sessionId);
    if (sessionId) router.back();
    else router.replace({ pathname: '/session/[id]', params: { id } });
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <ScreenHeader
        title={initial ? 'Extracted text' : 'Paste text'}
        left={<Button testID="close-editor" title={changed ? 'Cancel' : 'Close'} variant="ghost" onPress={() => router.back()} />}
        right={<Button testID="save-text" title="Save" variant="primary" disabled={!changed || !value.trim() || leaving} onPress={save} />}
      />
      <TextInput
        testID="text-input"
        value={value}
        onChangeText={setValue}
        multiline
        autoFocus={!initial}
        textAlignVertical="top"
        accessibilityLabel="Extracted text"
        placeholder="Paste or type the text you want to ask about…"
        placeholderTextColor={colors.placeholder}
        style={[styles.input, { color: colors.text }]}
      />
      <View style={[styles.footer, { borderTopColor: colors.border, paddingBottom: bottom + 8 }]}>
        <Text size={13} color={colors.textMuted} style={styles.flex}>
          {initial ? 'Fix any mistakes, then save. The AI will use the new text.' : 'Save to start asking questions about it.'}
        </Text>
        {value ? <CopyButton text={value} /> : null}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  input: { flex: 1, padding: 16, fontSize: 16, lineHeight: 26 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, paddingHorizontal: 16, paddingTop: 8 },
});
