const toInt = (value, fallback) => {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const DEFAULT_MODEL = 'gemini-3.1-flash-lite';

export const config = Object.freeze({
  port: toInt(process.env.PORT, 5050),
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  gemini: {
    apiKey: process.env.GEMINI_API_KEY?.trim() || '',
    extractModel: process.env.GEMINI_EXTRACT_MODEL?.trim() || DEFAULT_MODEL,
    chatModel: process.env.GEMINI_CHAT_MODEL?.trim() || DEFAULT_MODEL,
    timeoutMs: toInt(process.env.GEMINI_TIMEOUT_SECONDS, 40) * 1000,
  },
  upload: {
    maxFileSizeBytes: toInt(process.env.MAX_FILE_SIZE_MB, 10) * 1024 * 1024,
    maxFiles: toInt(process.env.MAX_FILES_PER_REQUEST, 10),
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
  chat: {
    maxContentChars: 400_000,
    maxHistoryMessages: 30,
    maxQuestionChars: 4_000,
  },
});
