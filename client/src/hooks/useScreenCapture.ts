import { useCallback } from 'react';
import { useMediaStream } from './useMediaStream';

export const isScreenCaptureSupported = () =>
  typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getDisplayMedia);

const acquire = () =>
  navigator.mediaDevices.getDisplayMedia({
    video: { width: { ideal: 3840 }, height: { ideal: 2160 }, frameRate: { ideal: 5 } },
    audio: false,
  });

/** Screen / window / tab sharing via getDisplayMedia. */
export function useScreenCapture() {
  const describeError = useCallback((err: unknown) => {
    const name = (err as DOMException)?.name;
    if (name === 'NotAllowedError' || name === 'AbortError') return ''; // user cancelled the picker
    if (!isScreenCaptureSupported()) return 'Screen capture is not supported in this browser. Try Chrome, Edge or Firefox on a computer.';
    return `Could not start screen sharing: ${(err as Error)?.message ?? 'unknown error'}`;
  }, []);
  return useMediaStream(acquire, describeError);
}
