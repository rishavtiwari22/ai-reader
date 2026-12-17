import { request } from './http';
import type { ChatMessage, ExtractResponse, HealthInfo, SourceKind } from '../types';

export function getHealth(signal?: AbortSignal) {
  return request<HealthInfo>('/api/health', { signal });
}

export function extractText(images: { blob: Blob; name: string }[], source: SourceKind) {
  const form = new FormData();
  form.append('source', source);
  for (const img of images) form.append('images', img.blob, img.name);
  return request<ExtractResponse>('/api/extract-text', { method: 'POST', body: form });
}

export function askQuestion(params: { content: string; history: ChatMessage[]; question: string }) {
  const history = params.history
    .filter((m) => !m.isError)
    .map(({ role, content }) => ({ role, content }));
  return request<{ answer: string }>('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: params.content, history, question: params.question }),
  });
}

/** Checks a key with the server before saving it (uses no generation quota). */
export function verifyApiKey(apiKey: string) {
  return request<{ valid: true; model: string }>('/api/verify-key', { method: 'POST' }, apiKey);
}
