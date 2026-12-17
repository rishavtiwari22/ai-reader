import { Router } from 'express';
import { config } from '../config/index.js';
import { isGeminiConfigured } from '../services/geminiService.js';

const router = Router();

/** GET /api/health → backend status and (non-secret) model configuration. */
router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    /** True when the server has its own key in .env (used when a user hasn't added one). */
    geminiConfigured: isGeminiConfigured(),
    acceptsUserKeys: true,
    models: { extract: config.gemini.extractModel, chat: config.gemini.chatModel },
    limits: {
      maxFileSizeMB: Math.round(config.upload.maxFileSizeBytes / 1024 / 1024),
      maxFiles: config.upload.maxFiles,
      allowedTypes: config.upload.allowedMimeTypes,
    },
    uptimeSeconds: Math.round(process.uptime()),
  });
});

export default router;
