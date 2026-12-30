import { useCallback } from 'react';
import { extractText } from '@/api/gemini';
import { AUTO_ACTIONS, getPreferences } from '@/store/preferences';
import { useSessionStore } from '@/store/SessionContext';
import { createSession } from '@/store/sessionReducer';
import type { PageImage } from '@/types';
import { mapWithConcurrency } from '@/utils/concurrency';

const PAGES_AT_ONCE = 3;

/** A saved file (see savePage, savePdf). Photos are named by their page number. */
export type NewPage = Pick<PageImage, 'id' | 'kind'> & { name?: string };

/** Adds pages or text to a session, reads them with Gemini and hands the text to the AI. */
export function useExtraction() {
  const { state, dispatch } = useSessionStore();
  const { sessions } = state;

  /** The existing session, or a new one. Arms the automatic question if nothing was asked yet. */
  const openSession = useCallback(
    (sessionId?: string) => {
      let session = sessions.find((s) => s.id === sessionId);
      if (!session) {
        session = createSession();
        dispatch({ type: 'ADD_SESSION', session });
      }
      if (session.messages.length === 0 && AUTO_ACTIONS[getPreferences().autoAction].prompt) {
        dispatch({ type: 'SET_AUTO_ASK', id: session.id, value: true });
      }
      return session;
    },
    [dispatch, sessions],
  );

  /** Reads pages, a few at a time, then adds their text in page order. */
  const run = useCallback(
    async (sessionId: string, images: PageImage[]) => {
      const update = (img: PageImage, patch: Partial<PageImage>) =>
        dispatch({ type: 'UPDATE_IMAGE', id: sessionId, imageId: img.id, patch });
      images.forEach((img) => update(img, { status: 'extracting', error: undefined }));

      const texts = await mapWithConcurrency(images, PAGES_AT_ONCE, async (img) => {
        try {
          const page = await extractText(img);
          return { img, page };
        } catch (err) {
          update(img, { status: 'error', error: (err as Error).message || 'Text extraction failed.' });
          return null;
        }
      });

      // The text is added before its pages are marked done, so an app closed in between reads them
      // again instead of losing them.
      const read = texts.filter((t) => t !== null);
      const text = read.map((t) => t.page.text).filter(Boolean).join('\n\n---\n\n');
      if (text) {
        dispatch({ type: 'APPEND_TEXT', id: sessionId, text });
        dispatch({ type: 'SEND_TO_AI', id: sessionId });
      }
      for (const { img, page } of read) {
        if (page.quality === 'none') update(img, { status: 'error', quality: 'none', error: `No readable text found ${img.kind === 'pdf' ? 'in this PDF' : 'on this page'}.` });
        else update(img, { status: 'done', quality: page.quality, notes: page.notes });
      }
    },
    [dispatch],
  );

  /** Adds saved photos or PDFs and starts reading them. Returns the session's id. */
  const addPages = useCallback(
    (pages: NewPage[], sessionId?: string) => {
      const session = openSession(sessionId);
      const images = pages.map((page, i): PageImage => ({ name: `Page ${session.images.length + i + 1}`, ...page, status: 'extracting' }));
      dispatch({ type: 'ADD_IMAGES', id: session.id, images });
      run(session.id, images);
      return session.id;
    },
    [dispatch, openSession, run],
  );

  /** Replaces the text the AI answers from. Returns the session's id. */
  const setText = useCallback(
    (text: string, sessionId?: string) => {
      const { id } = openSession(sessionId);
      dispatch({ type: 'SET_TEXT', id, text });
      dispatch({ type: 'SEND_TO_AI', id });
      return id;
    },
    [dispatch, openSession],
  );

  const retry = useCallback(
    (sessionId: string, images: PageImage[]) => {
      openSession(sessionId);
      return run(sessionId, images);
    },
    [openSession, run],
  );

  return { addPages, setText, retry, run };
}
