export type SourceKind = 'screen' | 'document';
export type WorkspaceMode = 'home' | 'screen' | 'book';
export type ExtractQuality = 'good' | 'partial' | 'poor' | 'none';

export interface CapturedImage {
  id: string;
  source: SourceKind;
  name: string;
  /** Object URL for previews. Images live in memory only and are not persisted. */
  url: string;
  blob: Blob;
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
  /** True while the title is generated automatically from the content. */
  autoTitle: boolean;
  createdAt: number;
  updatedAt: number;
  mode: WorkspaceMode;
  /** The (editable) extracted text. */
  text: string;
  /** The snapshot of text the AI is currently answering from; null until "Send to AI". */
  aiContext: string | null;
  messages: ChatMessage[];
  imageCount: number;
  /** Phone flow: ask the automatic question as soon as the text reaches the AI. Saved, so it survives a reload. */
  pendingAutoAsk?: boolean;
}

export interface HealthInfo {
  status: 'ok';
  /** The server has its own key in .env (used when the user hasn't added one). */
  geminiConfigured: boolean;
  acceptsUserKeys?: boolean;
  models: { extract: string; chat: string };
  limits: { maxFileSizeMB: number; maxFiles: number; allowedTypes: string[] };
}

export interface ExtractedPage {
  index: number;
  filename: string;
  text: string;
  quality: ExtractQuality;
  notes: string;
  error?: string;
}

export interface ExtractResponse {
  pages: ExtractedPage[];
  text: string;
}
