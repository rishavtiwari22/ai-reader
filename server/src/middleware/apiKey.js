import { HttpError } from './httpError.js';

export const API_KEY_HEADER = 'x-gemini-api-key';
// Classic keys look like "AIza…"; newer ones contain dots (e.g. "AQ.…").
const KEY_PATTERN = /^[A-Za-z0-9._-]{20,300}$/;

/**
 * Reads the user's own Gemini key from the X-Gemini-Api-Key header (sent by the browser from
 * localStorage). It is used for this request only: never stored, never logged.
 * Sets req.geminiApiKey (undefined → the server's own key from .env is used, if any).
 */
export function readUserApiKey(req, _res, next) {
  const raw = req.get(API_KEY_HEADER);
  if (raw === undefined || raw.trim() === '') return next();
  const key = raw.trim();
  if (!KEY_PATTERN.test(key)) {
    return next(new HttpError(400, 'That doesn\'t look like a Gemini API key. Check it in Settings.', 'INVALID_API_KEY'));
  }
  req.geminiApiKey = key;
  next();
}
