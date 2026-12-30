import { Pressable, StyleSheet } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { TOUCH } from '@/theme/tokens';
import { Text } from './Text';

interface ChipProps {
  label: string;
  onPress: () => void;
  /** Set for a choice between chips; leave out for a chip that does something. */
  selected?: boolean;
  disabled?: boolean;
}

export function Chip({ label, onPress, selected, disabled }: ChipProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={selected === undefined ? 'button' : 'radio'}
      accessibilityState={{ disabled: Boolean(disabled), ...(selected === undefined ? {} : { checked: selected }) }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? colors.accent : pressed ? colors.pressed : colors.surface,
          borderColor: selected ? colors.accent : colors.border,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      <Text size={14} weight="medium" color={selected ? colors.onAccent : colors.text}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { minHeight: TOUCH, justifyContent: 'center', borderWidth: 1, borderRadius: TOUCH / 2, paddingHorizontal: 16 },
});
