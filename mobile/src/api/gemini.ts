import { GEMINI_URL } from '@/config/env';
import { getApiKey } from '@/store/apiKey';
import type { ChatMessage, PageImage, PageText } from '@/types';
import { pageFile } from '@/utils/image';
import { CHAT_SYSTEM_PROMPT, EXTRACTION_REQUEST, EXTRACTION_SCHEMA, EXTRACTION_SYSTEM_PROMPT, PDF_REQUEST } from './prompts';

/** Talks to Google Gemini straight from the phone, with the user's own key. */

/** Same model as the website's default: it has the most generous free daily quota. */
export const MODEL = 'gemini-3.1-flash-lite';

const TIMEOUT_MS = 40_000;
/** A long PDF takes minutes to transcribe. */
const PDF_TIMEOUT_MS = 240_000;
const RETRY_DELAY_MS = 1_000;
const MAX_HISTORY_MESSAGES = 30;
const MAX_CONTENT_CHARS = 400_000;

interface GeminiReply {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
}

/** Checks a key by looking up the model, which uses no generation quota. */
export async function verifyApiKey(apiKey: string) {
  // Anything else can't be sent as a header, e.g. a whole sentence pasted by mistake.
  if (!/^[A-Za-z0-9._-]{20,300}$/.test(apiKey)) {
    throw new Error("That doesn't look like a Gemini API key. Copy it again from Google AI Studio.");
  }
  await call(`models/${MODEL}`, apiKey);
}

/** Reads the text of one page photo or PDF. */
export async function extractText(page: PageImage): Promise<PageText> {
  const pdf = page.kind === 'pdf';
  const data = await pageFile(page).base64();
  const mimeType = pdf ? 'application/pdf' : 'image/jpeg';
  const body = {
    contents: [{ role: 'user', parts: [{ inlineData: { mimeType, data } }, { text: pdf ? PDF_REQUEST : EXTRACTION_REQUEST }] }],
    systemInstruction: { parts: [{ text: EXTRACTION_SYSTEM_PROMPT }] },
    generationConfig: { temperature: 0, responseMimeType: 'application/json', responseJsonSchema: EXTRACTION_SCHEMA },
  };
  return parsePage(await generate(body, { timeout: pdf ? PDF_TIMEOUT_MS : TIMEOUT_MS, whole: true }));
}

function parsePage(raw: string): PageText {
  let parsed: Partial<PageText>;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = { text: raw }; // the model ignored the JSON format: the whole reply is the text
  }
  const text = typeof parsed.text === 'string' ? parsed.text.trim() : '';
  const known = parsed.quality && ['good', 'partial', 'poor', 'none'].includes(parsed.quality);
  return {
    text,
    quality: !text ? 'none' : known ? parsed.quality! : 'partial',
    notes: typeof parsed.notes === 'string' ? parsed.notes.trim() : '',
  };
}

/** Answers a question from the captured content only. */
export function askQuestion({ content, history, question }: { content: string; history: ChatMessage[]; question: string }) {
  if (content.length > MAX_CONTENT_CHARS) {
    throw new Error(`This session's text is too long (max ${MAX_CONTENT_CHARS / 1000},000 characters). Shorten it, or start a new session.`);
  }
  const turns = history.filter((m) => !m.isError && m.content.trim()).slice(-MAX_HISTORY_MESSAGES);
  while (turns[0]?.role === 'assistant') turns.shift(); // Gemini expects the user to speak first
  return generate({
    contents: [
      ...turns.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      { role: 'user', parts: [{ text: question }] },
    ],
    systemInstruction: { parts: [{ text: `${CHAT_SYSTEM_PROMPT}\n\n<content>\n${content}\n</content>` }] },
    generationConfig: { temperature: 0.3 },
  });
}

/** `whole`: half an answer is an error, e.g. when a PDF has more text than fits in one reply. */
async function generate(body: object, { timeout = TIMEOUT_MS, whole = false } = {}) {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error('Add your Gemini API key in Settings to start.');
  const reply = (await call(`models/${MODEL}:generateContent`, apiKey, body, timeout)) as GeminiReply;
  if (reply.promptFeedback?.blockReason) throw new Error(`Gemini declined this request (${reply.promptFeedback.blockReason}).`);
  const candidate = reply.candidates?.[0];
  if (whole && candidate?.finishReason === 'MAX_TOKENS') {
    throw new Error('This has too much text to read in one go. Split it into smaller parts and add them one by one.');
  }
  const text = (candidate?.content?.parts ?? []).map((p) => (p.thought ? '' : (p.text ?? ''))).join('').trim();
  if (!text) {
    const reason = candidate?.finishReason && candidate.finishReason !== 'STOP' ? ` (${candidate.finishReason})` : '';
    throw new Error(`Gemini returned an empty answer${reason}. Please try again.`);
  }
  return text;
}

/** One request, tried a second time if Gemini has a temporary problem. */
async function call(path: string, apiKey: string, body?: object, timeout = TIMEOUT_MS) {
  let res = await send(path, apiKey, body, timeout);
  if (res.status === 408 || res.status >= 500) {
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    res = await send(path, apiKey, body, timeout);
  }
  if (res.status < 200 || res.status >= 300) throw new Error(describeError(res.status, res.json));
  if (!res.json) throw new Error('Gemini sent an unexpected reply. Please try again.');
  return res.json;
}

async function send(path: string, apiKey: string, body: object | undefined, timeout: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(`${GEMINI_URL}/v1/${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'x-goog-api-key': apiKey, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      // Not from Gemini, e.g. a Wi-Fi login page.
    }
    return { status: res.status, json };
  } catch {
    throw new Error(
      controller.signal.aborted
        ? 'Gemini took too long to respond. Please try again.'
        : "Can't reach Gemini. Check your internet connection and try again.",
    );
  } finally {
    clearTimeout(timer);
  }
}

function describeError(status: number, json: { error?: { message?: string } } | null) {
  const message = json?.error?.message ?? '';
  if (status === 429) return 'Gemini rate limit reached (free tier). Wait a minute and try again.';
  if (/location is not supported/i.test(message)) return "Gemini isn't available in your country yet.";
  if (status === 401 || status === 403 || /API[_ ]?key/i.test(message)) return 'Gemini rejected this API key. Check your key in Settings.';
  if (status === 404) return `The Gemini model this app uses (${MODEL}) is no longer available. Please update the app.`;
  if (/document has no pages/i.test(message)) return "This PDF couldn't be opened. It may be damaged or protected by a password.";
  if (status === 400) return `Gemini could not process this request: ${message || 'unknown problem'}`;
  return 'Gemini is unavailable right now. Please try again shortly.';
}
