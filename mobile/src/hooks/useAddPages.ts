import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { getApiKey } from '@/store/apiKey';
import { MAX_PAGES_AT_ONCE, savePages, savePdf } from '@/utils/image';
import { useExtraction } from './useExtraction';

/** The ways to add pages (camera, photos and PDF), for a new session or an existing one. */
export function useAddPages(sessionId?: string) {
  const { addPages } = useExtraction();
  const [preparing, setPreparing] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);

  /** Without a key, ask for one first instead of failing after the photo. */
  const blocked = () => {
    if (getApiKey()) return false;
    router.push('/api-key');
    return true;
  };

  const openCamera = () => {
    setProblems([]);
    if (!blocked()) router.push({ pathname: '/camera', params: sessionId ? { sessionId } : {} });
  };

  /** Opens the photo picker. Returns the session's id once at least one photo was added. */
  const pickPhotos = async () => {
    setProblems([]);
    if (preparing || blocked()) return null;
    setPreparing(true);
    try {
      // Android's photo picker needs no permission: the app only sees the photos that are chosen.
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: MAX_PAGES_AT_ONCE,
        orderedSelection: true,
        quality: 1,
      });
      if (result.canceled) return null;
      const saved = await savePages(result.assets);
      setProblems(saved.problems);
      return saved.ids.length ? addPages(saved.ids.map((id) => ({ id })), sessionId) : null;
    } catch (err) {
      console.warn('Photo picker failed', err);
      setProblems(["Your photos couldn't be opened. Please try again."]);
      return null;
    } finally {
      setPreparing(false);
    }
  };

  /** Opens Android's file picker. Returns the session's id once a PDF was added. */
  const pickPdf = async () => {
    setProblems([]);
    if (preparing || blocked()) return null;
    setPreparing(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: false });
      if (result.canceled) return null;
      const [{ uri, name, size }] = result.assets;
      return addPages([{ id: await savePdf(uri, size), kind: 'pdf', name }], sessionId);
    } catch (err) {
      console.warn('Could not add a PDF', err);
      const message = (err as Error).message ?? '';
      setProblems([message.startsWith('This PDF') ? message : "This PDF couldn't be opened. Please try again."]);
      return null;
    } finally {
      setPreparing(false);
    }
  };

  return { openCamera, pickPhotos, pickPdf, preparing, problems };
}
