import { router, Tabs } from 'expo-router';
import Camera from 'lucide-react-native/icons/camera';
import MessagesSquare from 'lucide-react-native/icons/messages-square';
import Settings from 'lucide-react-native/icons/settings';
import { useEffect } from 'react';
import { getApiKey } from '@/store/apiKey';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

/** Ask for a key once each time the app starts, like the website does once per visit. */
let askedForKey = false;

export default function TabLayout() {
  const { colors } = useTheme();

  useEffect(() => {
    if (askedForKey) return;
    askedForKey = true;
    if (!getApiKey()) router.push('/api-key');
  }, []);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.accentText,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12 },
        tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.border },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Scan', tabBarIcon: ({ color, size }) => <Camera color={color} size={size} /> }} />
      <Tabs.Screen name="sessions" options={{ title: 'Sessions', tabBarIcon: ({ color, size }) => <MessagesSquare color={color} size={size} /> }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: ({ color, size }) => <Settings color={color} size={size} /> }} />
    </Tabs>
  );
}
