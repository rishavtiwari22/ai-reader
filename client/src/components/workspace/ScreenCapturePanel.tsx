import { Camera, Monitor, MonitorX, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { isScreenCaptureSupported, useScreenCapture } from '../../hooks/useScreenCapture';
import { Banner } from '../ui/Banner';
import { Button } from '../ui/Button';

interface ScreenCapturePanelProps {
  onCapture: (blob: Blob) => void;
  busy: boolean;
}

export function ScreenCapturePanel({ onCapture, busy }: ScreenCapturePanelProps) {
  const { status, error, stream, videoRef, start, stop, captureFrame, setError } = useScreenCapture();
  const [flashKey, setFlashKey] = useState(0);
  const [capturing, setCapturing] = useState(false);
  const active = status === 'active';
  const surface = stream?.getVideoTracks()[0]?.getSettings().displaySurface;
  const label = stream?.getVideoTracks()[0]?.label;

  const capture = async () => {
    setCapturing(true);
    try {
      const blob = await captureFrame();
      setFlashKey((k) => k + 1);
      onCapture(blob);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setCapturing(false);
    }
  };

  if (!isScreenCaptureSupported()) {
    return (
      <Banner tone="warning">
        Screen capture isn't available in this browser (mobile browsers don't support it). Use Chrome, Edge or Firefox on a computer,
        or switch to the Book scanner to upload a screenshot.
      </Banner>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
        {active ? (
          <>
            <video ref={videoRef} muted playsInline className="aspect-video w-full bg-black object-contain" />
            <div className="absolute top-3 left-3 flex items-center gap-2 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-red-500" />
              </span>
              Sharing {surface === 'browser' ? 'tab' : surface === 'window' ? 'window' : 'screen'}
              {label && <span className="hidden max-w-48 truncate font-normal text-white/70 sm:inline">· {label}</span>}
            </div>
            {flashKey > 0 && <div key={flashKey} className="pointer-events-none absolute inset-0 animate-flash bg-white" />}
          </>
        ) : (
          <div className="flex aspect-video flex-col items-center justify-center gap-4 p-6 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-white shadow-sm dark:bg-zinc-800">
              <Monitor className="size-6 text-zinc-500" />
            </div>
            <div>
              <p className="font-medium">Share a screen, window or tab</p>
              <p className="mt-1 text-sm text-zinc-500">Your browser will ask which one. Nothing is recorded — only the frames you capture are sent.</p>
            </div>
            <Button variant="primary" size="lg" onClick={start} loading={status === 'requesting'} icon={<Monitor className="size-4" />}>
              Start screen sharing
            </Button>
          </div>
        )}
      </div>

      {active && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="lg" onClick={capture} loading={capturing} icon={<Camera className="size-4" />}>
            Capture & extract
          </Button>
          <Button size="lg" onClick={start} icon={<RefreshCw className="size-4" />}>
            Change source
          </Button>
          <Button size="lg" variant="ghost" onClick={stop} icon={<MonitorX className="size-4" />} className="text-red-600 hover:text-red-700 dark:text-red-400">
            Stop sharing
          </Button>
          {busy && <span className="text-[13px] text-zinc-500">Reading text… you can keep capturing.</span>}
        </div>
      )}

      {error && <Banner tone="error">{error}</Banner>}
    </div>
  );
}
