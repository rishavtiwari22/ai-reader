import { useNetworkState } from 'expo-network';
import { router } from 'expo-router';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { useApiKey } from '@/store/apiKey';

/** Shown at the top of a screen when there is no API key or no internet. */
export function StatusBanner() {
  const apiKey = useApiKey();
  const { isConnected } = useNetworkState();
  if (isConnected === false) {
    return <Banner tone="info" message="You're offline. Saved sessions still open, but reading pages and asking questions need internet." />;
  }
  if (!apiKey) {
    return (
      <Banner
        message="Add your Gemini API key to start."
        action={<Button testID="add-key" title="Add key" variant="primary" onPress={() => router.push('/api-key')} />}
      />
    );
  }
  return null;
}
