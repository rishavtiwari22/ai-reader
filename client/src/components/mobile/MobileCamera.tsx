import { Images, SwitchCamera, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCamera } from '../../hooks/useCamera';
import { Spinner } from '../ui/Spinner';

/** True when the in-app camera can be used (needs HTTPS or localhost). */
export const canUseInAppCamera = () =>
  typeof window !== 'undefined' && window.isSecureContext && Boolean(navigator.mediaDevices?.getUserMedia);

interface MobileCameraProps {
  open: boolean;
  onClose: () => void;
  onCapture: (blob: Blob) => void;
  /** Fallback when the camera can't start (permission denied etc.). */
  onUseNativePicker: () => void;
}

/**
 * Full-screen camera inside the app. Unlike the phone's camera app, the page never goes to the
 * background, so the phone can't unload it while a photo is being taken.
 */
export function MobileCamera({ open, ...props }: MobileCameraProps) {
  if (!open) return null;
  return createPortal(<CameraScreen {...props} />, document.body);
}

function CameraScreen({ onClose, onCapture, onUseNativePicker }: Omit<MobileCameraProps, 'open'>) {
  const { status, error, videoRef, start, captureFrame, flip, facing, setError } = useCamera();
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(false);
  /** The stream can be "active" a moment before the video has real frames to capture. */
  const [videoReady, setVideoReady] = useState(false);
  const ready = status === 'active' && videoReady;

  useEffect(() => {
    setVideoReady(false);
    start();
  }, [start, facing]);

  const shoot = async () => {
    setBusy(true);
    try {
      const blob = await captureFrame();
      setFlash(true);
      navigator.vibrate?.(30);
      onCapture(blob);
      setTimeout(onClose, 180); // let the flash show, then go straight to the answer
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white" role="dialog" aria-modal="true" aria-label="Camera">
      <div className="relative min-h-0 flex-1">
        <video
          ref={videoRef}
          muted
          playsInline
          autoPlay
          onPlaying={(e) => e.currentTarget.videoWidth > 0 && setVideoReady(true)}
          onLoadedData={(e) => e.currentTarget.videoWidth > 0 && setVideoReady(true)}
          className="absolute inset-0 size-full object-cover"
        />
        {!ready && !error && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Spinner className="size-7 text-white/80" />
          </div>
        )}
        {/* page guide */}
        {ready && (
          <div className="pointer-events-none absolute inset-x-6 top-[12%] bottom-[10%] rounded-2xl border-2 border-white/50 shadow-[0_0_0_9999px_rgba(0,0,0,0.25)]" />
        )}
        {flash && <div className="pointer-events-none absolute inset-0 animate-flash bg-white" />}

        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close camera"
            className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-black/45 backdrop-blur"
          >
            <X className="size-6" />
          </button>
          <span className="rounded-full bg-black/45 px-3 py-1.5 text-sm backdrop-blur">Fit the page inside the frame</span>
          <button
            type="button"
            onClick={flip}
            aria-label="Switch camera"
            className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-black/45 backdrop-blur"
          >
            <SwitchCamera className="size-5" />
          </button>
        </div>

        {error && (
          <div className="absolute inset-x-4 top-1/3 rounded-2xl bg-zinc-900/95 p-4 text-center text-sm">
            <p>{error}</p>
            <div className="mt-3 flex justify-center gap-2">
              <button type="button" onClick={start} className="h-10 cursor-pointer rounded-full bg-white/15 px-4">
                Try again
              </button>
              <button type="button" onClick={onUseNativePicker} className="h-10 cursor-pointer rounded-full bg-indigo-600 px-4">
                Use phone camera
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between px-8 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={onUseNativePicker}
          aria-label="Choose from photos"
          className="flex size-12 cursor-pointer items-center justify-center rounded-full bg-white/10"
        >
          <Images className="size-6" />
        </button>
        <button
          type="button"
          onClick={shoot}
          disabled={!ready || busy}
          aria-label="Take photo"
          className="flex size-20 cursor-pointer items-center justify-center rounded-full border-4 border-white/90 transition-transform active:scale-90 disabled:opacity-40"
        >
          <span className="size-16 rounded-full bg-white" />
        </button>
        <span className="size-12" />
      </div>
    </div>
  );
}
