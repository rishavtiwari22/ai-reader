import { useCallback, useState } from 'react';
import { useMediaStream } from './useMediaStream';

export type Facing = 'environment' | 'user';

export const isCameraSupported = () =>
  typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);

/** Device camera via getUserMedia, preferring the back camera and high resolution for legible text. */
export function useCamera() {
  const [facing, setFacing] = useState<Facing>('environment');

  const acquire = useCallback(
    () =>
      navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facing }, width: { ideal: 2560 }, height: { ideal: 1440 } },
        audio: false,
      }),
    [facing],
  );

  const describeError = useCallback((err: unknown) => {
    const name = (err as DOMException)?.name;
    if (!isCameraSupported()) return 'Camera access is not available in this browser.';
    if (name === 'NotAllowedError') return 'Camera permission was denied. Allow camera access in your browser settings and try again.';
    if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera was found on this device.';
    if (name === 'NotReadableError') return 'The camera is being used by another app.';
    return `Could not start the camera: ${(err as Error)?.message ?? 'unknown error'}`;
  }, []);

  const media = useMediaStream(acquire, describeError);
  const flip = useCallback(() => setFacing((f) => (f === 'environment' ? 'user' : 'environment')), []);
  return { ...media, facing, flip };
}
