import { getApiKey } from '../store/apiKey';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** fetch() wrapper that returns parsed JSON or throws an ApiError with the server's message. */
export async function request<T>(path: string, init: RequestInit = {}, apiKeyOverride?: string): Promise<T> {
  const headers = new Headers(init.headers);
  const apiKey = apiKeyOverride ?? getApiKey();
  if (apiKey) headers.set('X-Gemini-Api-Key', apiKey);

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, { ...init, headers });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Is the backend running?');
  }

  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      body?.error?.message ??
      (res.status >= 500 ? 'The server had a problem. Please try again.' : `Request failed (${res.status}).`);
    throw new ApiError(res.status, body?.error?.code ?? 'HTTP_ERROR', message);
  }
  return body as T;
}
