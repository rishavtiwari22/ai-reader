const BASE = [
  'Summarize this page',
  'Give me the important points',
  'Explain this in simple language',
  'Generate 5 MCQs from this content',
  'Explain the difficult words',
  'Give practical examples',
];

const looksLikeCode = (text: string) =>
  /```|\b(function|const|let|def|class|import|return|public static|#include)\b|[{};]\s*$/m.test(text);

/** Picks suggested prompts that fit the captured content. */
export function getSuggestions(content: string): string[] {
  return looksLikeCode(content) ? ['Explain this code', ...BASE.slice(0, 5)] : BASE;
}
