import { Camera, Check, SwitchCamera } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useCamera } from '../../hooks/useCamera';
import { Banner } from '../ui/Banner';
import { Button, IconButton } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Spinner } from '../ui/Spinner';

interface CameraModalProps {
  open: boolean;
  onClose: () => void;
  onCapture: (blob: Blob, pageNumber: number) => void;
}

export function CameraModal({ open, onClose, onCapture }: CameraModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Scan pages with camera" className="max-w-2xl">
      {open && <CameraView onClose={onClose} onCapture={onCapture} />}
    </Modal>
  );
}

/** Mounted only while the modal is open, so the camera turns off when it closes. */
function CameraView({ onClose, onCapture }: Omit<CameraModalProps, 'open'>) {
  const { status, error, videoRef, start, captureFrame, flip, facing, setError } = useCamera();
  const [count, setCount] = useState(0);
  const [flashKey, setFlashKey] = useState(0);

  // Start (and restart after flipping) the camera.
  useEffect(() => {
    start();
  }, [start, facing]);

  const shoot = async () => {
    try {
      const blob = await captureFrame();
      const n = count + 1;
      setCount(n);
      setFlashKey((k) => k + 1);
      onCapture(blob, n);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-4 p-5">
      <div className="relative overflow-hidden rounded-xl bg-black">
        <video ref={videoRef} muted playsInline className="aspect-[4/3] w-full object-contain" />
        {status !== 'active' && !error && (
          <div className="absolute inset-0 flex items-center justify-center text-white/80">
            <Spinner className="size-6" />
          </div>
        )}
        {flashKey > 0 && <div key={flashKey} className="pointer-events-none absolute inset-0 animate-flash bg-white" />}
        {count > 0 && (
          <div className="absolute top-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">
            {count} page{count === 1 ? '' : 's'} captured
          </div>
        )}
      </div>

      {error && (
        <Banner tone="error" action={<Button size="sm" onClick={start}>Retry</Button>}>
          {error}
        </Banner>
      )}

      <div className="flex items-center justify-between gap-3">
        <IconButton label="Switch camera" onClick={flip} className="size-10">
          <SwitchCamera className="size-5" />
        </IconButton>
        <button
          type="button"
          onClick={shoot}
          disabled={status !== 'active'}
          aria-label="Capture page"
          className="flex size-16 cursor-pointer items-center justify-center rounded-full border-4 border-zinc-200 bg-indigo-600 text-white shadow-lg transition-transform hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700"
        >
          <Camera className="size-6" />
        </button>
        <Button variant={count ? 'primary' : 'secondary'} icon={<Check className="size-4" />} onClick={onClose}>
          Done
        </Button>
      </div>
      <p className="text-center text-xs text-zinc-500">Each photo is sent for text extraction right away. Capture as many pages as you like.</p>
    </div>
  );
}
