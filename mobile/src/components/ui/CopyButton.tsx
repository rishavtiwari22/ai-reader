import * as Clipboard from 'expo-clipboard';
import Check from 'lucide-react-native/icons/check';
import Copy from 'lucide-react-native/icons/copy';
import { useEffect, useState } from 'react';
import { ToastAndroid } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ActionButton } from './ActionButton';

export function CopyButton({ text }: { text: string }) {
  const { colors } = useTheme();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = () =>
    Clipboard.setStringAsync(text)
      .then(() => setCopied(true))
      .catch(() => ToastAndroid.show("Couldn't copy the text.", ToastAndroid.SHORT));

  return <ActionButton testID="copy" icon={copied ? Check : Copy} color={copied ? colors.success.icon : undefined} title={copied ? 'Copied' : 'Copy'} onPress={copy} />;
}
