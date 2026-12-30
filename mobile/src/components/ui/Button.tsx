import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { TOUCH } from '@/theme/tokens';
import { Text } from './Text';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger-ghost';
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Button({ title, onPress, variant = 'secondary', icon: Icon, loading, disabled, style, testID }: ButtonProps) {
  const { colors } = useTheme();
  const inactive = disabled || loading;
  const color = { primary: colors.onAccent, secondary: colors.text, ghost: colors.textMuted, 'danger-ghost': colors.danger }[variant];
  const background = (pressed: boolean) => {
    if (variant === 'primary') return pressed ? colors.accentPressed : colors.accent;
    if (pressed) return colors.pressed;
    return variant === 'secondary' ? colors.surface : 'transparent';
  };
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(inactive), busy: Boolean(loading) }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: background(pressed), opacity: inactive ? 0.55 : 1 },
        variant === 'secondary' && { borderWidth: 1, borderColor: colors.border },
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={color} /> : Icon ? <Icon size={18} color={color} /> : null}
      <Text weight="medium" color={color} style={styles.label}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: TOUCH,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  label: { flexShrink: 1, textAlign: 'center' },
});
