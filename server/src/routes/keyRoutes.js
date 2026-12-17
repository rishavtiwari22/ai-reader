import { Router } from 'express';
import { HttpError } from '../middleware/httpError.js';
import { verifyApiKey } from '../services/geminiService.js';

const router = Router();

/**
 * POST /api/verify-key  (header X-Gemini-Api-Key)
 * → { valid: true, model } or an error (401 GEMINI_AUTH_FAILED for a bad key).
 */
router.post('/verify-key', async (req, res) => {
  if (!req.geminiApiKey) throw new HttpError(400, 'Paste your Gemini API key first.', 'NO_API_KEY');
  const { model } = await verifyApiKey(req.geminiApiKey);
  res.json({ valid: true, model });
});

export default router;
