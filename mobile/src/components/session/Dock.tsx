import ArrowUp from 'lucide-react-native/icons/arrow-up';
import Camera from 'lucide-react-native/icons/camera';
import { useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Chip } from '@/components/ui/Chip';
import { IconButton } from '@/components/ui/IconButton';
import { useBottomInset } from '@/hooks/useBottomInset';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, TOUCH } from '@/theme/tokens';

interface DockProps {
  suggestions: string[];
  onAsk: (question: string) => void;
  onScan: () => void;
  canAsk: boolean;
  busy: boolean;
}

/** Bottom bar in thumb reach: one-tap follow-ups, the camera for another page, and the question box. */
export function Dock({ suggestions, onAsk, onScan, canAsk, busy }: DockProps) {
  const { colors } = useTheme();
  const bottom = useBottomInset();
  const [value, setValue] = useState('');
  const canSend = Boolean(value.trim()) && canAsk && !busy;

  const submit = () => {
    if (!canSend) return;
    onAsk(value);
    setValue('');
    Keyboard.dismiss(); // so the answer is visible
  };

  return (
    <View style={[styles.dock, { backgroundColor: colors.background, borderTopColor: colors.border, paddingBottom: bottom + 8 }]}>
      {canAsk && (
        <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {suggestions.map((q) => (
            <Chip key={q} label={q} disabled={busy} onPress={() => onAsk(q)} />
          ))}
        </ScrollView>
      )}
      <View style={styles.row}>
        <IconButton testID="dock-camera" icon={Camera} label="Scan another page" onPress={onScan} />
        <View style={[styles.box, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <TextInput
            testID="question"
            value={value}
            onChangeText={setValue}
            onSubmitEditing={submit}
            submitBehavior="submit"
            returnKeyType="send"
            editable={canAsk}
            multiline
            maxLength={4000}
            accessibilityLabel="Ask a question"
            placeholder={canAsk ? 'Ask about this page…' : 'Waiting for text…'}
            placeholderTextColor={colors.placeholder}
            style={[styles.input, { color: colors.text }]}
          />
          <Pressable
            testID="send"
            onPress={submit}
            disabled={!canSend}
            accessibilityRole="button"
            accessibilityLabel="Send"
            accessibilityState={{ disabled: !canSend, busy }}
            style={styles.send}
          >
            <View style={[styles.sendCircle, { backgroundColor: canSend ? colors.accent : colors.pressed }]}>
              {busy ? <ActivityIndicator size="small" color={colors.textMuted} /> : <ArrowUp size={18} color={canSend ? colors.onAccent : colors.textMuted} />}
            </View>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: { borderTopWidth: 1, paddingTop: 8, gap: 8 },
  chips: { gap: 8, paddingHorizontal: 12 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, paddingLeft: 4, paddingRight: 12 },
  box: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', borderWidth: 1, borderRadius: 25, paddingLeft: 16 },
  input: { flex: 1, minHeight: TOUCH, maxHeight: 120, fontSize: 16, fontFamily: fonts.regular, paddingVertical: 12 },
  send: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  sendCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
