import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

interface TextProps extends RNTextProps {
  size?: number;
  weight?: keyof typeof fonts;
  color?: string;
}

export function Text({ size = 15, weight = 'regular', color, style, ...props }: TextProps) {
  const { colors } = useTheme();
  return (
    <RNText
      style={[{ fontFamily: fonts[weight], fontSize: size, lineHeight: Math.round(size * 1.45), color: color ?? colors.text }, style]}
      {...props}
    />
  );
}

/** Styled words inside a <Text>. Size, colour and font come from the surrounding text unless set. */
export function Span({ weight, color, style, ...props }: Omit<TextProps, 'size'>) {
  return <RNText style={[weight && { fontFamily: fonts[weight] }, color ? { color } : null, style]} {...props} />;
}
