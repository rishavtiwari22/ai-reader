import { useCallback } from 'react';
import { extractText } from '../api/readerApi';
import { useSessionStore } from '../store/SessionContext';
import type { CapturedImage, SourceKind } from '../types';
import { createId } from '../utils/id';

export interface ExtractOptions {
  /** Immediately make the updated text the AI's context (phone flow). */
  autoSend?: boolean;
}

export interface NewImage {
  blob: Blob;
  name: string;
}

/**
 * Adds images to a session and immediately extracts their text with Gemini.
 * The session id is captured when called, so results land in the right session even if the user switches.
 */
export function useExtraction() {
  const { dispatch } = useSessionStore();

  const runExtraction = useCallback(
    async (sessionId: string, images: CapturedImage[], source: SourceKind, options: ExtractOptions = {}) => {
      images.forEach((img) =>
        dispatch({ type: 'UPDATE_IMAGE', id: sessionId, imageId: img.id, patch: { status: 'extracting', error: undefined } }),
      );
      try {
        const res = await extractText(images, source);
        res.pages.forEach((page) => {
          const img = images[page.index];
          if (!img) return;
          dispatch({
            type: 'UPDATE_IMAGE',
            id: sessionId,
            imageId: img.id,
            patch: page.error
              ? { status: 'error', error: page.error }
              : {
                  status: 'done',
                  quality: page.quality,
                  notes: page.notes,
                  error: page.quality === 'none' ? 'No readable text found in this image.' : undefined,
                },
          });
        });
        const text = res.pages
          .filter((p) => p.text)
          .map((p) => p.text)
          .join('\n\n---\n\n');
        if (text) {
          dispatch({ type: 'APPEND_TEXT', id: sessionId, text });
          // Reducer actions run in order, so this snapshots the text including the new page.
          if (options.autoSend) dispatch({ type: 'SEND_TO_AI', id: sessionId });
        }
      } catch (err) {
        const message = (err as Error).message || 'Text extraction failed.';
        images.forEach((img) =>
          dispatch({ type: 'UPDATE_IMAGE', id: sessionId, imageId: img.id, patch: { status: 'error', error: message } }),
        );
      }
    },
    [dispatch],
  );

  /** Adds new images to the session and starts extracting them. */
  const addAndExtract = useCallback(
    (sessionId: string, files: NewImage[], source: SourceKind, options?: ExtractOptions) => {
      if (files.length === 0) return;
      const images: CapturedImage[] = files.map((f) => ({
        id: createId(),
        source,
        name: f.name,
        blob: f.blob,
        url: URL.createObjectURL(f.blob),
        status: 'extracting',
      }));
      dispatch({ type: 'ADD_IMAGES', id: sessionId, images });
      return runExtraction(sessionId, images, source, options);
    },
    [dispatch, runExtraction],
  );

  /** Retries a single image that failed. */
  const retry = useCallback(
    (sessionId: string, image: CapturedImage, options?: ExtractOptions) =>
      runExtraction(sessionId, [image], image.source, options),
    [runExtraction],
  );

  return { addAndExtract, retry };
}
