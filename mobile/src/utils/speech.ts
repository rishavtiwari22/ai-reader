import * as Speech from 'expo-speech';
import { ToastAndroid } from 'react-native';
import { createStore } from '@/store/createStore';

/** Reads answers aloud with the phone's own voice, one answer at a time. */

/** The id of the message being read, or null. */
const speakingId = createStore<string | null>(null);
export const useSpeakingId = speakingId.use;

/** Every speak or stop bumps this, so callbacks from an older run are ignored. */
let run = 0;

/** Turns Markdown into plain sentences that sound natural when read aloud. */
export function toSpeakable(markdown: string) {
  return markdown
    .replace(/```[\s\S]*?```/g, ' (code block) ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+(.*)$/gm, '$1.')
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+(.*?)[.!?:;]?\s*$/gm, '$1.')
    .replace(/^\s*\|?[-:\s|]+\|?\s*$/gm, '')
    .replace(/\|/g, ', ')
    .replace(/[*_~>#]/g, '')
    .replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, '')
    .replace(/\n{2,}/g, '. ')
    .replace(/\s+/g, ' ')
    .replace(/\.(\s*\.)+/g, '.')
    .trim();
}

/** Splits text at sentence ends, because Android refuses very long pieces. */
export function toChunks(text: string, limit = 700) {
  const pieces = text
    .split(/(?<=[.!?;:।])\s+/)
    .flatMap((s) => s.match(new RegExp(`[\\s\\S]{1,${limit}}(?=\\s|$)|[\\s\\S]{1,${limit}}`, 'g')) ?? []);
  const chunks: string[] = [];
  for (const piece of pieces) {
    const last = chunks[chunks.length - 1];
    if (last && last.length + piece.length < limit) chunks[chunks.length - 1] = `${last} ${piece}`;
    else chunks.push(piece);
  }
  return chunks.map((c) => c.trim()).filter(Boolean);
}

/** Hindi needs a Hindi voice; everything else uses the phone's default voice. */
const languageOf = (text: string) => (/\p{Script=Devanagari}/u.test(text) ? 'hi-IN' : undefined);

export function stopSpeaking() {
  run++;
  speakingId.set(null);
  Speech.stop();
}

export async function speak(id: string, markdown: string) {
  const token = ++run;
  const chunks = toChunks(toSpeakable(markdown));
  if (chunks.length === 0) return;
  speakingId.set(id);
  await Speech.stop();
  if (token !== run) return;
  const finish = () => {
    if (token === run) speakingId.set(null);
  };
  chunks.forEach((chunk, i) =>
    Speech.speak(chunk, {
      language: languageOf(chunk),
      onDone: i === chunks.length - 1 ? finish : undefined,
      onError: () => {
        if (token !== run) return;
        stopSpeaking();
        ToastAndroid.show("Your phone couldn't read this aloud. Check its text-to-speech settings.", ToastAndroid.LONG);
      },
    }),
  );
}
