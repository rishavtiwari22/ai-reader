import { router } from 'expo-router';
import ScanText from 'lucide-react-native/icons/scan-text';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiKeyForm } from '@/components/settings/ApiKeyForm';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useBottomInset } from '@/hooks/useBottomInset';
import { useTheme } from '@/theme/ThemeProvider';

const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Opens by itself when the app starts without a saved key. */
export default function ApiKeyScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const bottom = useBottomInset();

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: bottom + 16 }]}
      >
        <View style={styles.header}>
          <View style={[styles.logo, { backgroundColor: colors.accent }]}>
            <ScanText size={26} color={colors.onAccent} />
          </View>
          <Text size={22} weight="semibold" accessibilityRole="header" style={styles.center}>
            Add your Gemini API key
          </Text>
          <Text color={colors.textMuted} style={styles.center}>
            Lumen uses Google Gemini to read pages and answer questions. Use your own free key: it only takes a minute.
          </Text>
        </View>
        <ApiKeyForm onSaved={close} />
        <Button testID="skip-key" title="Not now" variant="ghost" onPress={close} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 24, gap: 16, width: '100%', maxWidth: 520, alignSelf: 'center' },
  header: { alignItems: 'center', gap: 8, marginBottom: 8 },
  logo: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  center: { textAlign: 'center' },
});
