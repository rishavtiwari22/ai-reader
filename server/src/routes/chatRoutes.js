import { Router } from 'express';
import { config } from '../config/index.js';
import { HttpError } from '../middleware/httpError.js';
import { answerQuestion } from '../services/geminiService.js';

const router = Router();
const { maxContentChars, maxHistoryMessages, maxQuestionChars } = config.chat;

/**
 * POST /api/chat
 * JSON: { content: string, history?: {role: "user"|"assistant", content: string}[], question: string }
 * → { answer: string }
 */
router.post('/chat', async (req, res) => {
  const { content, history = [], question } = req.body ?? {};

  if (typeof content !== 'string' || !content.trim()) {
    throw new HttpError(400, 'No captured content was sent. Extract some text first.', 'NO_CONTENT');
  }
  if (content.length > maxContentChars) {
    throw new HttpError(413, `Captured content is too long (max ${maxContentChars.toLocaleString()} characters).`, 'CONTENT_TOO_LONG');
  }
  if (typeof question !== 'string' || !question.trim()) {
    throw new HttpError(400, 'Please type a question.', 'NO_QUESTION');
  }
  if (question.length > maxQuestionChars) {
    throw new HttpError(413, `Question is too long (max ${maxQuestionChars} characters).`, 'QUESTION_TOO_LONG');
  }
  if (!Array.isArray(history)) {
    throw new HttpError(400, '"history" must be an array.', 'INVALID_HISTORY');
  }

  const cleanHistory = history
    .filter(
      (m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim(),
    )
    .slice(-maxHistoryMessages)
    .map((m) => ({ role: m.role, content: m.content }));
  // Gemini expects the conversation to start with a user turn.
  while (cleanHistory[0]?.role === 'assistant') cleanHistory.shift();

  const answer = await answerQuestion({
    content: content.trim(),
    history: cleanHistory,
    question: question.trim(),
    apiKey: req.geminiApiKey,
  });
  res.json({ answer });
});

export default router;
