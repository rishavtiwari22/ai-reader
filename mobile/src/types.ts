export type ExtractQuality = 'good' | 'partial' | 'poor' | 'none';

/** A scanned page, or a whole PDF. */
export interface PageImage {
  id: string;
  /** Missing means a photo. */
  kind?: 'pdf';
  name: string;
  status: 'extracting' | 'done' | 'error';
  quality?: ExtractQuality;
  notes?: string;
  error?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  /** An assistant message that represents a failed request. Excluded from history. */
  isError?: boolean;
}

export interface Session {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  /** The (editable) extracted text. */
  text: string;
  /** The snapshot of text the AI answers from; null until there is text. */
  aiContext: string | null;
  messages: ChatMessage[];
  /** The scanned pages and PDFs. They are files named after the image id (see utils/image). */
  images: PageImage[];
  /** Ask the automatic question as soon as the text reaches the AI. Saved, so it survives a restart. */
  pendingAutoAsk?: boolean;
}

/** What Gemini read on one page. */
export interface PageText {
  text: string;
  quality: ExtractQuality;
  notes: string;
}
