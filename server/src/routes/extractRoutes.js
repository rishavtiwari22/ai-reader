import { Router } from 'express';
import { uploadImages } from '../middleware/upload.js';
import { HttpError } from '../middleware/httpError.js';
import { extractTextFromImage } from '../services/geminiService.js';
import { detectImageMime } from '../utils/imageSignature.js';
import { mapWithConcurrency } from '../utils/concurrency.js';

const router = Router();
const SOURCES = new Set(['screen', 'document']);

/**
 * POST /api/extract-text
 * multipart/form-data: images (1..n files), source ("screen" | "document")
 * → { pages: [{ index, filename, text, quality, notes, error? }], text }
 */
router.post('/extract-text', uploadImages, async (req, res) => {
  const files = req.files ?? [];
  if (files.length === 0) {
    throw new HttpError(400, 'Attach at least one image in the "images" field.', 'NO_IMAGES');
  }
  const source = SOURCES.has(req.body?.source) ? req.body.source : 'document';

  for (const file of files) {
    const actual = detectImageMime(file.buffer);
    if (!actual) {
      throw new HttpError(415, `"${file.originalname}" is not a valid JPG, PNG or WEBP image.`, 'INVALID_IMAGE');
    }
    file.mimetype = actual;
  }

  const pages = await mapWithConcurrency(files, 3, async (file, index) => {
    try {
      const result = await extractTextFromImage({
        buffer: file.buffer,
        mimeType: file.mimetype,
        source,
        apiKey: req.geminiApiKey,
      });
      return { index, filename: file.originalname, ...result };
    } catch (error) {
      return { index, filename: file.originalname, text: '', quality: 'none', notes: '', error };
    }
  });

  // If every page failed, surface the real error (bad key, rate limit…) with its status code.
  if (pages.every((p) => p.error)) throw pages[0].error;

  const text = pages
    .filter((p) => p.text)
    .map((p) => (pages.length > 1 ? `## Page ${p.index + 1}\n\n${p.text}` : p.text))
    .join('\n\n---\n\n');

  res.json({
    pages: pages.map(({ error, ...page }) =>
      error ? { ...page, error: error.message || 'Extraction failed.' } : page,
    ),
    text,
  });
});

export default router;
