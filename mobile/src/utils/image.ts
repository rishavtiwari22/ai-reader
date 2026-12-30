import { randomUUID } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { PageImage } from '@/types';

/** Longest edge sent to the AI. Large enough to keep small text legible. */
const MAX_EDGE = 3200;
export const MAX_PAGES_AT_ONCE = 10;
/** Gemini takes up to 50 MB, but the whole file has to fit in the phone's memory to be sent. */
const MAX_PDF_MB = 20;

const pagesDir = new Directory(Paths.document, 'pages');

/** Pages are named after their id, because the app's folder path can change after an update. */
export const pageFile = ({ id, kind }: Pick<PageImage, 'id' | 'kind'>) => new File(pagesDir, `${id}.${kind ?? 'jpg'}`);

/** A place in the app's own storage for a new page. */
function newPage(kind?: 'pdf') {
  if (!pagesDir.exists) pagesDir.create({ intermediates: true, idempotent: true });
  const id = randomUUID();
  return { id, file: pageFile({ id, kind }) };
}

export interface PickedImage {
  uri: string;
  width: number;
  height: number;
}

/**
 * Turns a photo (any size, also HEIC) into a compact upright JPEG in the app's own storage.
 * Returns the new page's id.
 */
export async function savePage({ uri, width, height }: PickedImage): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > MAX_EDGE) context.resize(width >= height ? { width: MAX_EDGE } : { height: MAX_EDGE });
  const rendered = await context.renderAsync();
  const result = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.86 });
  const { id, file } = newPage();
  await new File(result.uri).move(file);
  return id;
}

/** Copies a picked PDF into the app's own storage. Returns the new page's id. */
export async function savePdf(uri: string, size = new File(uri).size) {
  if (size > MAX_PDF_MB * 1024 * 1024) throw new Error(`This PDF is too large (max ${MAX_PDF_MB} MB). Split it into smaller parts.`);
  const { id, file } = newPage('pdf');
  await new File(uri).copy(file);
  return id;
}

/** Saves several picked photos, collecting problems instead of throwing. */
export async function savePages(images: PickedImage[]) {
  const ids: string[] = [];
  const problems: string[] = [];
  if (images.length > MAX_PAGES_AT_ONCE) problems.push(`Only the first ${MAX_PAGES_AT_ONCE} photos were added.`);
  // One at a time: decoding several large photos at once can run a phone out of memory.
  for (const image of images.slice(0, MAX_PAGES_AT_ONCE)) {
    try {
      ids.push(await savePage(image));
    } catch (err) {
      console.warn('Could not prepare a photo', err);
      problems.push("A photo couldn't be opened. Try another one.");
    }
  }
  return { ids, problems: [...new Set(problems)] };
}

export function deletePage(id: string) {
  try {
    for (const file of [pageFile({ id }), pageFile({ id, kind: 'pdf' })]) if (file.exists) file.delete();
  } catch (err) {
    console.warn('Could not delete a page', err);
  }
}

/** Removes files no session uses any more (e.g. the app was closed before a delete finished). */
export function deleteUnusedPages(usedIds: Set<string>) {
  if (!pagesDir.exists) return;
  for (const entry of pagesDir.list()) {
    const id = entry.name.replace(/\.(jpg|pdf)$/, '');
    if (!usedIds.has(id)) deletePage(id);
  }
}
