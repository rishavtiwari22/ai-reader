import { router } from 'expo-router';
import Camera from 'lucide-react-native/icons/camera';
import ClipboardPaste from 'lucide-react-native/icons/clipboard-paste';
import FileText from 'lucide-react-native/icons/file-text';
import Images from 'lucide-react-native/icons/images';
import { Pressable, StyleSheet, View } from 'react-native';
import { AutoActionPicker } from '@/components/common/AutoActionPicker';
import { SectionTitle } from '@/components/common/SectionTitle';
import { SessionRow } from '@/components/common/SessionRow';
import { TabScreen } from '@/components/common/TabScreen';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useAddPages } from '@/hooks/useAddPages';
import { AUTO_ACTIONS, usePreferences } from '@/store/preferences';
import { useSessionStore } from '@/store/SessionContext';
import { useTheme } from '@/theme/ThemeProvider';

export default function ScanTab() {
  const { colors } = useTheme();
  const { state } = useSessionStore();
  const { autoAction } = usePreferences();
  const { openCamera, pickPhotos, pickPdf, preparing, problems } = useAddPages();
  const recent = state.sessions.slice(0, 3);
  const hint = AUTO_ACTIONS[autoAction].prompt
    ? `You'll get “${AUTO_ACTIONS[autoAction].label.toLowerCase()}” automatically.`
    : 'The text is extracted and ready for your questions.';

  const upload = async (pick: () => Promise<string | null>) => {
    const id = await pick();
    if (id) router.push({ pathname: '/session/[id]', params: { id } });
  };

  return (
    <TabScreen title={'Snap a page,\nget the answer.'}>
      <Text color={colors.textMuted}>{hint}</Text>
      {problems.length > 0 && <Banner tone="error" message={problems.join(' ')} />}

      <Pressable
        testID="scan"
        onPress={openCamera}
        accessibilityRole="button"
        accessibilityLabel="Scan a page"
        accessibilityHint="Opens your camera"
        style={({ pressed }) => [styles.hero, { backgroundColor: pressed ? colors.accentPressed : colors.accent }]}
      >
        <View style={styles.heroIcon}>
          <Camera size={32} color={colors.onAccent} />
        </View>
        <Text size={20} weight="semibold" color={colors.onAccent}>
          Scan a page
        </Text>
        <Text size={14} color={colors.onAccent}>
          Opens your camera
        </Text>
      </Pressable>

      <View style={styles.row}>
        <Button testID="photos" title="Photos" icon={Images} loading={preparing} onPress={() => upload(pickPhotos)} style={styles.half} />
        <Button testID="pdf" title="PDF" icon={FileText} disabled={preparing} onPress={() => upload(pickPdf)} style={styles.half} />
      </View>
      <Button testID="paste-text" title="Paste text" icon={ClipboardPaste} onPress={() => router.push('/text-editor')} />

      <AutoActionPicker />

      {recent.length > 0 && (
        <View style={styles.recent}>
          <SectionTitle>Continue where you left off</SectionTitle>
          {recent.map((s) => (
            <SessionRow key={s.id} session={s} />
          ))}
        </View>
      )}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  hero: { minHeight: 180, borderRadius: 24, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 4 },
  heroIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.15)', marginBottom: 8 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  recent: { gap: 8 },
});
