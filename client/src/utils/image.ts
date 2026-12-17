export const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
/** Longest edge sent to the AI. Large enough to keep small text legible. */
const MAX_EDGE = 3200;

/** Draws a video's current frame (screen share or camera) to a JPEG blob. */
export async function captureVideoFrame(video: HTMLVideoElement): Promise<Blob> {
  const { videoWidth: w, videoHeight: h } = video;
  if (!w || !h) throw new Error('The video is not ready yet. Try again in a moment.');
  const scale = Math.min(1, MAX_EDGE / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not supported in this browser.');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvasToBlob(canvas, 'image/jpeg', 0.92);
}

/** Files at or below this size in a supported format are sent untouched. */
const SEND_AS_IS_BYTES = 2.5 * 1024 * 1024;

/**
 * Makes a user-picked image ready to upload. Phone photos (often 4-12 MB, sometimes HEIC)
 * are decoded with EXIF rotation applied, scaled down and re-encoded as JPEG, which makes
 * uploads over mobile data much faster without hurting text legibility.
 * Throws an Error with a user-friendly message when the file can't be used.
 */
export async function prepareUpload(file: File): Promise<Blob> {
  const supported = ALLOWED_TYPES.includes(file.type);
  if (supported && file.size <= SEND_AS_IS_BYTES) return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(
      supported ? `"${file.name}" could not be read as an image.` : `"${file.name}" is not supported. Use JPG, PNG or WEBP.`,
    );
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await canvasToBlob(canvas, 'image/jpeg', 0.86);
  if (blob.size > MAX_FILE_BYTES) {
    throw new Error(`"${file.name}" is too large even after compression (max 10 MB).`);
  }
  return blob;
}

/** Prepares several picked files, collecting friendly problems instead of throwing. */
export async function prepareFiles(list: FileList | File[], maxFiles = 10) {
  const files = Array.from(list);
  const problems: string[] = [];
  if (files.length > maxFiles) problems.push(`Only the first ${maxFiles} images were added.`);
  const accepted: { blob: Blob; name: string }[] = [];
  for (const file of files.slice(0, maxFiles)) {
    try {
      const blob = await prepareUpload(file);
      const name = blob === file ? file.name : file.name.replace(/\.[^.]+$/, '') + '.jpg';
      accepted.push({ blob, name });
    } catch (err) {
      problems.push((err as Error).message);
    }
  }
  return { accepted, problems };
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode the image.'))), type, quality),
  );
}
