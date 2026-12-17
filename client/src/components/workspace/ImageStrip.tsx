import { AlertCircle, CheckCircle2, RotateCw, X } from 'lucide-react';
import { useState } from 'react';
import type { CapturedImage } from '../../types';
import { Banner } from '../ui/Banner';
import { Modal } from '../ui/Modal';
import { Spinner } from '../ui/Spinner';

interface ImageStripProps {
  images: CapturedImage[];
  onRemove: (image: CapturedImage) => void;
  onRetry: (image: CapturedImage) => void;
}

const QUALITY_LABEL = { good: 'Clear', partial: 'Partly unclear', poor: 'Hard to read', none: 'No text' } as const;

export function ImageStrip({ images, onRemove, onRetry }: ImageStripProps) {
  const [preview, setPreview] = useState<CapturedImage | null>(null);
  if (images.length === 0) return null;
  const errors = [...new Set(images.filter((img) => img.status === 'error' && img.error).map((img) => img.error!))];

  return (
    <section>
      <h3 className="mb-2 text-[13px] font-medium text-zinc-500">
        Captured {images.length === 1 ? 'image' : `images (${images.length})`}
      </h3>
      <div className="scrollbar-thin flex gap-3 overflow-x-auto pb-2">
        {images.map((img, i) => (
          <figure
            key={img.id}
            className="group relative w-40 shrink-0 animate-fade-in overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
          >
            <button type="button" onClick={() => setPreview(img)} className="block w-full cursor-zoom-in" aria-label={`Preview image ${i + 1}`}>
              <img src={img.url} alt={`Capture ${i + 1}`} className="h-28 w-full object-cover object-top" />
              {img.status === 'extracting' && (
                <div className="absolute inset-x-0 top-0 flex h-28 items-center justify-center bg-zinc-950/40">
                  <div className="shimmer absolute inset-0" />
                  <Spinner className="size-5 text-white" />
                </div>
              )}
            </button>
            <figcaption className="flex items-center gap-1.5 px-2.5 py-2 text-[11px]">
              <StatusLine image={img} index={i} />
              {img.status === 'error' && (
                <button
                  type="button"
                  onClick={() => onRetry(img)}
                  title="Retry extraction"
                  aria-label="Retry extraction"
                  className="ml-auto cursor-pointer rounded p-0.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                  <RotateCw className="size-3.5" />
                </button>
              )}
            </figcaption>
            <button
              type="button"
              onClick={() => onRemove(img)}
              aria-label="Remove image"
              title="Remove image (the extracted text stays)"
              className="absolute top-1.5 right-1.5 hidden size-6 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white group-hover:flex hover:bg-black/80 focus-visible:flex"
            >
              <X className="size-3.5" />
            </button>
          </figure>
        ))}
      </div>

      {errors.length > 0 && (
        <div className="mt-2">
          <Banner tone="error">
            {errors.map((e) => (
              <p key={e}>{e}</p>
            ))}
          </Banner>
        </div>
      )}

      <Modal open={Boolean(preview)} onClose={() => setPreview(null)} title={preview?.name} className="max-w-5xl">
        {preview && (
          <div className="max-h-[80vh] overflow-auto p-4">
            <img src={preview.url} alt={preview.name} className="mx-auto rounded-lg" />
            {preview.notes && <p className="mt-3 text-center text-[13px] text-zinc-500">{preview.notes}</p>}
          </div>
        )}
      </Modal>
    </section>
  );
}

function StatusLine({ image, index }: { image: CapturedImage; index: number }) {
  if (image.status === 'extracting') {
    return <span className="text-zinc-500">Reading text…</span>;
  }
  if (image.status === 'error' || image.quality === 'none') {
    return (
      <span className="flex min-w-0 items-center gap-1 text-red-600 dark:text-red-400" title={image.error}>
        <AlertCircle className="size-3.5 shrink-0" />
        <span className="truncate">{image.quality === 'none' ? 'No readable text' : 'Failed'}</span>
      </span>
    );
  }
  const warn = image.quality === 'partial' || image.quality === 'poor';
  return (
    <span
      className={`flex min-w-0 items-center gap-1 ${warn ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}
      title={image.notes || undefined}
    >
      {warn ? <AlertCircle className="size-3.5 shrink-0" /> : <CheckCircle2 className="size-3.5 shrink-0" />}
      <span className="truncate">
        #{index + 1} · {QUALITY_LABEL[image.quality ?? 'good']}
      </span>
    </span>
  );
}
