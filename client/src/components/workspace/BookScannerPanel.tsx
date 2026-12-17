import { Camera, ImagePlus, UploadCloud } from 'lucide-react';
import { useRef, useState, type DragEvent } from 'react';
import { isCameraSupported } from '../../hooks/useCamera';
import { ALLOWED_TYPES, prepareFiles } from '../../utils/image';
import type { NewImage } from '../../hooks/useExtraction';
import { Banner } from '../ui/Banner';
import { Button } from '../ui/Button';
import { CameraModal } from './CameraModal';

const MAX_FILES = 10;

export function BookScannerPanel({ onImages }: { onImages: (images: NewImage[]) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [cameraOpen, setCameraOpen] = useState(false);

  const handleFiles = async (list: FileList | File[]) => {
    const { accepted, problems } = await prepareFiles(list, MAX_FILES);
    setErrors(problems);
    if (accepted.length) onImages(accepted);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
          dragging
            ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-500/10'
            : 'border-zinc-200 bg-zinc-50/60 dark:border-zinc-800 dark:bg-zinc-900/50'
        }`}
      >
        <div className="flex size-14 items-center justify-center rounded-2xl bg-white shadow-sm dark:bg-zinc-800">
          <UploadCloud className="size-6 text-zinc-500" />
        </div>
        <div>
          <p className="font-medium">Drop page images here</p>
          <p className="mt-1 text-sm text-zinc-500">JPG, PNG or WEBP · up to {MAX_FILES} at a time · 10 MB each</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="primary" size="lg" icon={<ImagePlus className="size-4" />} onClick={() => inputRef.current?.click()}>
            Upload images
          </Button>
          {isCameraSupported() && (
            <Button size="lg" icon={<Camera className="size-4" />} onClick={() => setCameraOpen(true)}>
              Use camera
            </Button>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={[...ALLOWED_TYPES, 'image/heic', 'image/heif'].join(',')}
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files?.length) handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>
      <p className="text-xs text-zinc-500">
        Tip: lay the page flat, fill the frame and avoid glare for the best results.
      </p>

      {errors.length > 0 && (
        <Banner tone="error">
          <ul className="space-y-0.5">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </Banner>
      )}

      <CameraModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(blob, n) => onImages([{ blob, name: `camera-page-${n}.jpg` }])}
      />
    </div>
  );
}
