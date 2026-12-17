import { useSyncExternalStore } from 'react';
import type { TTSLogic } from 'speech-to-speech/tts';
import { getPreferences } from '../store/preferences';

/**
 * Reads answers aloud, one answer at a time.
 *
 * Natural voice (default): Piper neural TTS from the `speech-to-speech` package. It runs fully in
 * the browser; the first use downloads the voice (~60 MB) and engine (~9 MB), which are cached
 * afterwards. Text is spoken sentence by sentence: the next sentence is generated while the
 * current one plays, so speech starts quickly.
 *
 * Device voice: the browser's built-in speechSynthesis. Used when chosen in Settings, for text the
 * English Piper voice can't pronounce (e.g. Hindi), or if the natural voice fails to load.
 */

export const NATURAL_VOICE_ID = 'en_US-hfc_female-medium';

export type SpeechPhase = 'loading' | 'speaking';
export interface SpeechState {
  id: string | null;
  phase: SpeechPhase | null;
}

let state: SpeechState = { id: null, phase: null };
const listeners = new Set<() => void>();
function setState(next: SpeechState) {
  state = next;
  listeners.forEach((l) => l());
}

/** Every speak()/stop bumps this, so older runs notice they were cancelled. */
let runToken = 0;

const hasDeviceVoice = () => typeof window !== 'undefined' && 'speechSynthesis' in window;
const hasWebAudio = () =>
  typeof window !== 'undefined' &&
  ('AudioContext' in window || 'webkitAudioContext' in window) &&
  typeof WebAssembly !== 'undefined';

export const isSpeechSupported = () => hasDeviceVoice() || hasWebAudio();

/* ---------------- text clean-up ---------------- */

/** Turns Markdown into plain sentences that sound natural when read aloud. */
function toSpeakable(markdown: string) {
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
    .replace(/[\p{Extended_Pictographic}‍️]/gu, '')
    .replace(/\n{2,}/g, '. ')
    .replace(/\s+/g, ' ')
    .replace(/\.(\s*\.)+/g, '.')
    .trim();
}

/**
 * The voice library has a fixed cost per call (it reloads its pronunciation data), so a few big
 * chunks are much faster than many sentences. The first chunk is short so speech starts quickly;
 * later chunks are generated while the previous one plays.
 */
function toChunks(text: string) {
  const sentences = text
    .split(/(?<=[.!?;:])\s+/)
    .flatMap((s) => (s.length > 400 ? s.split(/(?<=,)\s+/) : [s]))
    .filter((s) => /[\p{L}\p{N}]/u.test(s));
  const chunks: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    const limit = chunks.length === 0 ? 140 : 700;
    if (current && current.length + sentence.length > limit) {
      chunks.push(current);
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

/** The Piper voice is English-only; text in other scripts (Hindi etc.) goes to the device voice. */
const isLatinText = (text: string) => !/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(text);

/* ---------------- natural voice (Piper) ---------------- */

let piper: Promise<TTSLogic> | null = null;
let piperFailed = false;
let piperReady = false;

function loadPiper() {
  if (!piper) {
    piper = import('speech-to-speech/tts')
      .then(async ({ TTSLogic }) => {
        const tts = new TTSLogic({ voiceId: NATURAL_VOICE_ID, useSharedAudioPlayer: false, enableWasmCache: true });
        await tts.initialize();
        localStorage.setItem(DOWNLOADED_KEY, '1');
        piperReady = true;
        return tts;
      })
      .catch((error) => {
        piper = null;
        piperFailed = true;
        throw error;
      });
  }
  return piper;
}

const DOWNLOADED_KEY = 'reader.naturalVoiceDownloaded';

/** Starts downloading the natural voice in the background (e.g. when the user turns it on). */
export function preloadNaturalVoice() {
  if (hasWebAudio()) loadPiper().catch(() => {});
}

/**
 * Loads the natural voice into memory ahead of time (e.g. while the AI is thinking), but only if it
 * was downloaded before — never starts a big download on its own.
 */
export function warmUpVoice() {
  if (getPreferences().voice !== 'natural' || piperFailed || !hasWebAudio()) return;
  if (localStorage.getItem(DOWNLOADED_KEY)) loadPiper().catch(() => {});
}

let audioContext: AudioContext | null = null;
let currentSource: AudioBufferSourceNode | null = null;

function getAudioContext() {
  if (!audioContext) {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioContext = new Ctx();
  }
  // Must run inside a tap at least once, or phones keep the audio muted.
  if (audioContext.state === 'suspended') void audioContext.resume();
  return audioContext;
}

/**
 * Phones only allow sound that starts from a tap. Auto-read starts after a network wait, so unlock
 * audio on the first tap anywhere in the app.
 */
if (typeof window !== 'undefined' && hasWebAudio()) {
  const unlock = () => {
    getAudioContext();
    window.removeEventListener('pointerdown', unlock, true);
  };
  window.addEventListener('pointerdown', unlock, true);
}

function play(samples: Float32Array, sampleRate: number) {
  return new Promise<void>((resolve) => {
    const ctx = getAudioContext();
    const buffer = ctx.createBuffer(1, samples.length, sampleRate);
    buffer.copyToChannel(new Float32Array(samples), 0);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => {
      if (currentSource === source) currentSource = null;
      resolve();
    };
    currentSource = source;
    source.start();
  });
}

async function speakNatural(id: string, text: string, token: number) {
  const chunks = toChunks(text);
  if (chunks.length === 0) return;
  if (!piperReady) setState({ id, phase: 'loading' });
  const tts = await loadPiper();
  if (token !== runToken) return;
  setState({ id, phase: 'speaking' });
  let next: Promise<Awaited<ReturnType<TTSLogic['synthesize']>>> | null = tts.synthesize(chunks[0]);
  for (let i = 0; i < chunks.length && next; i++) {
    const result = await next;
    if (token !== runToken) return;
    // Generate the next sentence while this one plays.
    next = i + 1 < chunks.length ? tts.synthesize(chunks[i + 1]) : null;
    next?.catch(() => {});
    await play(result.audio, result.sampleRate);
    if (token !== runToken) return;
  }
}

/* ---------------- device voice ---------------- */

function speakDevice(id: string, text: string, token: number) {
  return new Promise<void>((resolve) => {
    if (!hasDeviceVoice()) return resolve();
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    if (token === runToken) setState({ id, phase: 'speaking' });
    window.speechSynthesis.speak(utterance);
  });
}

/* ---------------- public API ---------------- */

function halt() {
  runToken++;
  if (currentSource) {
    currentSource.onended = null;
    try {
      currentSource.stop();
    } catch {
      /* already stopped */
    }
    currentSource = null;
  }
  if (hasDeviceVoice()) window.speechSynthesis.cancel();
}

export function stopSpeaking() {
  halt();
  setState({ id: null, phase: null });
}

export function speak(id: string, markdown: string) {
  halt();
  const token = runToken;
  const text = toSpeakable(markdown);
  if (!text) return;
  // Create/resume audio now, while we're still inside the user's tap.
  if (hasWebAudio()) getAudioContext();

  const useNatural =
    getPreferences().voice === 'natural' && hasWebAudio() && !piperFailed && isLatinText(text);

  const run = useNatural
    ? speakNatural(id, text, token).catch((error) => {
        console.warn('Natural voice unavailable, using the device voice instead.', error);
        if (token === runToken) return speakDevice(id, text, token);
      })
    : speakDevice(id, text, token);

  void run.finally(() => {
    if (token === runToken) setState({ id: null, phase: null });
  });
}

export function useSpeechState() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}
