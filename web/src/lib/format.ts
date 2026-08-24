/** Display helpers. None of these ever mutate what came from the API. */

/**
 * Filename from a stored path.
 *
 * metadata.source holds an absolute Windows path like
 * `C:\Users\Fernando\Documents\RAG\data\Lecture-08_26.pdf`, so this splits on BOTH
 * separators - a POSIX-only basename returns the whole string unchanged.
 *
 * Display only. The stored string is document identity (remove_by_source matches it
 * byte for byte) and must never be rewritten.
 */
export function basename(path: string): string {
  const parts = path.split(/[\\/]/);
  return parts[parts.length - 1] || path;
}

export function formatPages(pages: number[]): string | null {
  if (pages.length === 0) return null;
  return pages.length === 1 ? `p. ${pages[0]}` : `pp. ${pages.join(", ")}`;
}

export function formatHeadings(headings: string[]): string | null {
  // Some chunks carry an empty heading, which would render as a stray separator.
  const named = headings.filter((heading) => heading.trim().length > 0);
  if (named.length === 0) return null;
  return named.join(" › ");
}

/** A short, stable id for a message. */
export function messageId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
