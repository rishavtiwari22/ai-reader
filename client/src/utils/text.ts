export function countWords(text: string) {
  const m = text.trim().match(/\S+/g);
  return m ? m.length : 0;
}

/** Builds a short session title from the first heading or line of extracted text. */
export function deriveTitle(text: string): string | null {
  const line = text
    .split('\n')
    .map((l) => l.replace(/^[#>*\-\d.\s`|]+/, '').replace(/[*_`]/g, '').trim())
    .find((l) => l.length > 2);
  if (!line) return null;
  return line.length > 48 ? `${line.slice(0, 47).trimEnd()}…` : line;
}

export function formatRelativeTime(ts: number) {
  const diff = Date.now() - ts;
  const min = Math.round(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.round(hr / 24);
  if (day < 7) return `${day}d ago`;
  return new Date(ts).toLocaleDateString();
}
