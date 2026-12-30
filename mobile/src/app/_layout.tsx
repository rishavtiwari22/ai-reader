import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useResumeInterrupted } from '@/hooks/useResumeInterrupted';
import { loadApiKey } from '@/store/apiKey';
import { loadPreferences } from '@/store/preferences';
import { loadSessions, SessionProvider } from '@/store/SessionContext';
import { loadThemePreference } from '@/store/themePreference';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import type { Session } from '@/types';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold });
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const ready = sessions !== null && (fontsLoaded || Boolean(fontError)); // without Inter, Android's own font is used

  useEffect(() => {
    Promise.all([loadSessions(), loadApiKey(), loadThemePreference(), loadPreferences()]).then(([saved]) => setSessions(saved));
  }, []);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  return (
    <ThemeProvider>
      <SessionProvider initialSessions={sessions}>
        <Screens />
      </SessionProvider>
    </ThemeProvider>
  );
}

function Screens() {
  const { colors, isDark } = useTheme();
  useResumeInterrupted();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="session/[id]" />
        <Stack.Screen name="camera" options={{ animation: 'fade', contentStyle: { backgroundColor: '#000000' } }} />
        <Stack.Screen name="text-editor" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="api-key" options={{ animation: 'slide_from_bottom' }} />
      </Stack>
    </>
  );
}
