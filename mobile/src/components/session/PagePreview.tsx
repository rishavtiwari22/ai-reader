import { Image } from 'expo-image';
import FileText from 'lucide-react-native/icons/file-text';
import X from 'lucide-react-native/icons/x';
import { Modal, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenHeader } from '@/components/common/ScreenHeader';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import type { PageImage } from '@/types';
import { pageFile } from '@/utils/image';

const QUALITY = { good: 'Clear', partial: 'Partly unclear', poor: 'Hard to read', none: 'No readable text' } as const;

interface PagePreviewProps {
  image: PageImage | null;
  onClose: () => void;
  onRemove: (image: PageImage) => void;
}

export function PagePreview({ image, ...props }: PagePreviewProps) {
  return (
    <Modal visible={image !== null} onRequestClose={props.onClose} animationType="fade" statusBarTranslucent navigationBarTranslucent>
      <SafeAreaProvider>{image && <Preview image={image} {...props} />}</SafeAreaProvider>
    </Modal>
  );
}

function Preview({ image, onClose, onRemove }: PagePreviewProps & { image: PageImage }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const status = image.status === 'extracting' ? 'Reading text…' : (image.error ?? QUALITY[image.quality ?? 'good']);
  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenHeader title={image.name} left={<IconButton testID="close-preview" icon={X} label="Close" onPress={onClose} />} />
      {image.kind === 'pdf' ? (
        <View style={[styles.flex, styles.pdf]}>
          <FileText size={64} color={colors.textMuted} />
        </View>
      ) : (
        <Image source={{ uri: pageFile(image).uri }} style={styles.flex} contentFit="contain" accessibilityLabel={image.name} />
      )}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Text size={14} weight="medium">
          {status}
        </Text>
        {image.notes ? (
          <Text size={14} color={colors.textMuted}>
            {image.notes}
          </Text>
        ) : null}
        <Button testID="remove-page" title={`Remove ${image.kind === 'pdf' ? 'PDF' : 'photo'} (its text stays)`} variant="danger-ghost" onPress={() => onRemove(image)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pdf: { alignItems: 'center', justifyContent: 'center' },
  footer: { padding: 16, gap: 6 },
});
