import Info from 'lucide-react-native/icons/info';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

export function Banner({ tone = 'warning', message, action }: { tone?: 'warning' | 'info' | 'error'; message: string; action?: ReactNode }) {
  const { colors } = useTheme();
  const palette = colors[tone];
  const Icon = tone === 'info' ? Info : TriangleAlert;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.banner, { backgroundColor: palette.background, borderColor: palette.border }]}
    >
      <View style={styles.row}>
        <Icon size={18} color={palette.icon} style={styles.icon} />
        <Text size={14} color={palette.text} style={styles.message}>
          {message}
        </Text>
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 12 },
  row: { flexDirection: 'row', gap: 10 },
  icon: { marginTop: 1 },
  message: { flex: 1 },
});
