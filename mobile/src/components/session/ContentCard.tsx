import { Image } from 'expo-image';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import FileText from 'lucide-react-native/icons/file-text';
import Plus from 'lucide-react-native/icons/plus';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useElapsed, waitingMessage } from '@/hooks/useElapsed';
import { useTheme } from '@/theme/ThemeProvider';
import type { PageImage, Session } from '@/types';
import { pageFile } from '@/utils/image';
import { countWords } from '@/utils/text';

interface ContentCardProps {
  session: Session;
  onAddPage: () => void;
  onAddPdf: () => void;
  onOpenText: () => void;
  onOpenPage: (image: PageImage) => void;
  onRetry: (images: PageImage[]) => void;
}

/** The scanned pages and their text, at the top of the session. */
export function ContentCard({ session, onAddPage, onAddPdf, onOpenText, onOpenPage, onRetry }: ContentCardProps) {
  const { colors } = useTheme();
  const { images } = session;
  const extracting = images.some((i) => i.status === 'extracting');
  const seconds = useElapsed(extracting);
  const failed = images.filter((i) => i.status === 'error');
  const text = session.text.trim();
  const preview = text.replace(/[#*_`>|-]/g, '').replace(/\s+/g, ' ').slice(0, 220);
  const errors = [...new Set(failed.map((i) => i.error ?? 'Could not read this page.'))].join(' ');

  return (
    <View style={styles.stack}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {images.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pages}>
            {images.map((img, i) => (
              <Pressable
                key={img.id}
                testID={`page-${i + 1}`}
                onPress={() => onOpenPage(img)}
                accessibilityRole="imagebutton"
                accessibilityLabel={`${img.name}${img.status === 'extracting' ? ', reading' : img.status === 'error' ? ', could not be read' : ''}`}
                style={[styles.page, { backgroundColor: colors.pressed }]}
              >
                {img.kind === 'pdf' ? (
                  <View style={[StyleSheet.absoluteFill, styles.center]}>
                    <FileText size={24} color={colors.textMuted} />
                    <Text size={12} color={colors.textMuted}>
                      PDF
                    </Text>
                  </View>
                ) : (
                  <Image source={{ uri: pageFile(img).uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
                )}
                {img.status !== 'done' && (
                  <View style={[styles.overlay, { backgroundColor: img.status === 'error' ? 'rgba(185,28,28,0.7)' : 'rgba(0,0,0,0.45)' }]}>
                    {img.status === 'error' ? <TriangleAlert size={20} color="#ffffff" /> : <ActivityIndicator color="#ffffff" />}
                  </View>
                )}
              </Pressable>
            ))}
            <AddTile testID="add-page" title="Page" label="Add a page" onPress={onAddPage} />
            <AddTile testID="add-pdf" title="PDF" label="Add a PDF" onPress={onAddPdf} />
          </ScrollView>
        )}

        {extracting && !text ? (
          <Text weight="medium" accessibilityLiveRegion="polite" style={styles.body}>
            {waitingMessage(images.some((i) => i.kind === 'pdf' && i.status === 'extracting') ? 'Reading your PDF…' : 'Reading your page…', seconds)}
          </Text>
        ) : text ? (
          <Pressable testID="open-text" onPress={onOpenText} accessibilityRole="button" style={({ pressed }) => [styles.body, pressed && { backgroundColor: colors.pressed }]}>
            <Text size={14} color={colors.textMuted} numberOfLines={3}>
              {preview}
            </Text>
            <View style={styles.link}>
              <Text size={14} weight="medium" color={colors.accentText}>
                {countWords(text)} words{extracting ? ' · reading more…' : ''} · View & edit text
              </Text>
              <ChevronRight size={16} color={colors.accentText} />
            </View>
          </Pressable>
        ) : null}
      </View>

      {failed.length > 0 && (
        <Banner tone="error" message={errors} action={<Button testID="retry-pages" title="Try again" disabled={extracting} onPress={() => onRetry(failed)} />} />
      )}
    </View>
  );
}

function AddTile({ testID, title, label, onPress }: { testID: string; title: string; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.page, styles.add, { borderColor: colors.border }, pressed && { backgroundColor: colors.pressed }]}
    >
      <Plus size={20} color={colors.textMuted} />
      <Text size={12} color={colors.textMuted}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  card: { borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  pages: { gap: 8, padding: 12, paddingBottom: 4 },
  page: { width: 64, height: 64, borderRadius: 12, overflow: 'hidden' },
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  add: { borderWidth: 2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  body: { padding: 16 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
});
