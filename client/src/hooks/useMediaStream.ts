import { useCallback, useEffect, useRef, useState } from 'react';
import { captureVideoFrame } from '../utils/image';

type Status = 'idle' | 'requesting' | 'active' | 'error';

/**
 * Shared logic for live video sources (screen share and camera):
 * owns the MediaStream, attaches it to a <video>, grabs frames and cleans up.
 */
export function useMediaStream(acquire: () => Promise<MediaStream>, describeError: (err: unknown) => string) {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  /** Increments on every start/stop/unmount so a slow, outdated request can't win. */
  const requestRef = useRef(0);

  const stop = useCallback(() => {
    requestRef.current++;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setStream(null);
    setStatus('idle');
  }, []);

  const start = useCallback(async () => {
    const requestId = ++requestRef.current;
    setError(null);
    setStatus('requesting');
    try {
      const s = await acquire();
      if (requestId !== requestRef.current) {
        s.getTracks().forEach((t) => t.stop()); // superseded or unmounted meanwhile
        return;
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
      // The user can end sharing from the browser's own UI.
      s.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (streamRef.current === s) stop();
      });
      streamRef.current = s;
      setStream(s);
      setStatus('active');
    } catch (err) {
      if (requestId !== requestRef.current) return;
      const message = describeError(err);
      setError(message || null);
      setStatus(message ? 'error' : 'idle');
    }
  }, [acquire, describeError, stop]);

  // Attach the stream to the <video> whenever either changes.
  useEffect(() => {
    const video = videoRef.current;
    if (video && video.srcObject !== stream) {
      video.srcObject = stream;
      if (stream) video.play().catch(() => {});
    }
  });

  // Always release devices on unmount.
  useEffect(
    () => () => {
      requestRef.current++;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    },
    [],
  );

  const captureFrame = useCallback(async () => {
    if (!videoRef.current || !streamRef.current) throw new Error('Nothing is being shared.');
    return captureVideoFrame(videoRef.current);
  }, []);

  return { status, error, stream, videoRef, start, stop, captureFrame, setError };
}
