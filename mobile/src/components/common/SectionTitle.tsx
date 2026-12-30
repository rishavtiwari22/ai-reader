import type { ReactNode } from 'react';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';

export function SectionTitle({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <Text size={14} weight="medium" color={colors.textMuted} accessibilityRole="header" style={{ marginBottom: 8 }}>
      {children}
    </Text>
  );
}
