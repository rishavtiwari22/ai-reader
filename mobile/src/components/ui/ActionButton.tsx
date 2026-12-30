import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { TOUCH } from '@/theme/tokens';
import { Text } from './Text';

/** Small text-and-icon action under an answer. */
export function ActionButton({ icon: Icon, title, onPress, color, testID }: { icon: LucideIcon; title: string; onPress: () => void; color?: string; testID?: string }) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, pressed && { backgroundColor: colors.pressed }]}
    >
      <Icon size={16} color={color ?? colors.textMuted} />
      <Text size={13} color={colors.textMuted}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, borderRadius: 10 },
});
