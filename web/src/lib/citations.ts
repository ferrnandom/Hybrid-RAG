/**
 * Turning `[1]` in an answer into something clickable.
 *
 * Two rules govern this file, and both exist because the text is still arriving:
 *
 * 1. Parse the ACCUMULATED answer, never a single token. SSE routinely splits `[` from
 *    `1]` across two events, so a per-token parser produces a stream of broken chips.
 *    Re-parsing the whole answer on each render is cheap - answers cap at 800 tokens.
 *
 * 2. Resolution is an array index, not a search. `_format_context`, `sources`, and
 *    `hybrid_search` all number the same list with `enumerate(..., start=1)`, so
 *    citation n is always sources[n - 1] and chunks[n - 1].
 */

export type Segment =
  | { kind: "text"; value: string }
  | { kind: "citation"; value: string; citation: number };

const CITATION = /\[(\d{1,3})\]/g;

/**
 * Split one string into text and citation segments.
 *
 * `maxCitation` is how many sources actually exist. A number above it - a truncated
 * answer, or a model that invented a reference - stays plain text rather than becoming a
 * button that opens nothing.
 */
export function parseCitations(text: string, maxCitation: number): Segment[] {
  const segments: Segment[] = [];
  let cursor = 0;

  CITATION.lastIndex = 0;
  for (let match = CITATION.exec(text); match; match = CITATION.exec(text)) {
    const citation = Number(match[1]);
    if (citation < 1 || citation > maxCitation) continue; // leave it as text

    if (match.index > cursor) {
      // Drop the space the model puts before "[1]". Rendered as a superscript the marker
      // should sit against the word it belongs to - "calculus¹." not "calculus ¹ .".
      segments.push({
        kind: "text",
        value: text.slice(cursor, match.index).replace(/ $/, ""),
      });
    }
    segments.push({ kind: "citation", value: match[0], citation });
    cursor = match.index + match[0].length;
  }

  if (cursor < text.length) {
    segments.push({ kind: "text", value: text.slice(cursor) });
  }
  return segments;
}

/** Citation numbers actually used in an answer, in order of first appearance. */
export function citedNumbers(text: string, maxCitation: number): number[] {
  const seen = new Set<number>();
  for (const segment of parseCitations(text, maxCitation)) {
    if (segment.kind === "citation") seen.add(segment.citation);
  }
  return [...seen].sort((a, b) => a - b);
}
