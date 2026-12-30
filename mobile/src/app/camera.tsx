import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Images from 'lucide-react-native/icons/images';
import SwitchCamera from 'lucide-react-native/icons/switch-camera';
import X from 'lucide-react-native/icons/x';
import type { LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useAddPages } from '@/hooks/useAddPages';
import { useExtraction } from '@/hooks/useExtraction';
import { deletePage, savePage } from '@/utils/image';

/** Full-screen camera. One tap takes the page and goes straight to the answer. */
export default function CameraScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId?: string }>();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const { addPages } = useExtraction();
  const { pickPhotos, preparing, problems } = useAddPages(sessionId);
  const camera = useRef<CameraView>(null);
  const [facing, setFacing] = useState<CameraType>('back');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ask right away: the user just tapped "Scan a page".
  const asked = useRef(false);
  useEffect(() => {
    if (!permission || permission.granted || !permission.canAskAgain || asked.current) return;
    asked.current = true;
    requestPermission();
  }, [permission, requestPermission]);

  /** False once the user has left, e.g. by pressing back while a photo is still being saved. */
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  /** A new scan replaces the camera with its session; adding a page returns to the open session. */
  const show = (id: string) => (sessionId ? router.back() : router.replace({ pathname: '/session/[id]', params: { id } }));

  const shoot = async () => {
    if (!camera.current || !ready || busy) return;
    setBusy(true);
    setError(null);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      const photo = await camera.current.takePictureAsync({ quality: 0.95 });
      const page = await savePage(photo);
      if (open.current) show(addPages([{ id: page }], sessionId));
      else deletePage(page);
    } catch (err) {
      console.warn('Could not take the photo', err);
      setError("The photo couldn't be taken. Please try again.");
      setBusy(false);
    }
  };

  const pick = async () => {
    const id = await pickPhotos();
    if (id && open.current) show(id);
  };

  const granted = permission?.granted;
  const message = error ?? (problems.length ? problems.join(' ') : null);

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <View style={styles.preview}>
        {granted && (
          <CameraView
            ref={camera}
            style={StyleSheet.absoluteFill}
            facing={facing}
            onCameraReady={() => setReady(true)}
            onMountError={() => setError("The camera couldn't start. Close other camera apps, or choose a photo instead.")}
          />
        )}
        {granted && ready && <View pointerEvents="none" style={[styles.guide, { top: insets.top + 76 }]} />}
        {(busy || preparing || (granted && !ready && !error)) && (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#ffffff" />
          </View>
        )}
        {permission && !granted && (
          <View style={styles.centered}>
            <Text size={18} weight="semibold" color="#ffffff" style={styles.center}>
              Allow the camera to scan pages
            </Text>
            <Text color="#d4d4d8" style={styles.center}>
              Photos are used only to read the text on your page.
            </Text>
            <Button
              testID="allow-camera"
              title={permission.canAskAgain ? 'Allow camera' : 'Open phone settings'}
              variant="primary"
              onPress={() => (permission.canAskAgain ? requestPermission() : Linking.openSettings())}
            />
          </View>
        )}

        <View style={[styles.top, { paddingTop: insets.top + 12 }]}>
          <RoundButton testID="close-camera" icon={X} label="Close camera" onPress={() => router.back()} />
          {granted && (
            <Text size={14} color="#ffffff" style={styles.tip}>
              Fit the page inside the frame
            </Text>
          )}
          {granted ? (
            <RoundButton
              testID="flip-camera"
              icon={SwitchCamera}
              label="Switch camera"
              onPress={() => setFacing((f) => (f === 'back' ? 'front' : 'back'))}
            />
          ) : (
            <View style={styles.round} />
          )}
        </View>

        {message && (
          <View accessibilityLiveRegion="polite" style={styles.message}>
            <Text size={14} color="#ffffff" style={styles.center}>
              {message}
            </Text>
          </View>
        )}
      </View>

      <View style={[styles.controls, { paddingBottom: insets.bottom + 20 }]}>
        <RoundButton testID="camera-photos" icon={Images} label="Choose from photos" onPress={pick} />
        <Pressable
          testID="shutter"
          onPress={shoot}
          disabled={!ready || busy}
          accessibilityRole="button"
          accessibilityLabel="Take photo"
          style={({ pressed }) => [styles.shutter, { opacity: !ready || busy ? 0.4 : 1, transform: [{ scale: pressed ? 0.92 : 1 }] }]}
        >
          <View style={styles.shutterInner} />
        </Pressable>
        <View style={styles.round} />
      </View>
    </View>
  );
}

function RoundButton({ icon: Icon, label, onPress, testID }: { icon: LucideIcon; label: string; onPress: () => void; testID: string }) {
  return (
    <Pressable testID={testID} onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={[styles.round, styles.roundFill]}>
      <Icon size={22} color="#ffffff" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000' },
  preview: { flex: 1, overflow: 'hidden' },
  guide: { position: 'absolute', left: 24, right: 24, bottom: 24, borderWidth: 2, borderColor: 'rgba(255,255,255,0.55)', borderRadius: 16 },
  centered: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 32 },
  center: { textAlign: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 12 },
  tip: { flexShrink: 1, textAlign: 'center', backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  message: { position: 'absolute', left: 16, right: 16, bottom: 32, borderRadius: 14, padding: 14, backgroundColor: '#7f1d1d' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 32, paddingTop: 20 },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  roundFill: { backgroundColor: 'rgba(63,63,70,0.75)' },
  shutter: { width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#ffffff' },
});
