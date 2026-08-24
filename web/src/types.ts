/**
 * Mirrors the Pydantic models in main.py, one to one.
 *
 * If a model there changes, this file changes in the same commit. To remove the risk of
 * drift entirely, generate this from http://127.0.0.1:8000/openapi.json with
 * `npx openapi-typescript`.
 */

/** Citation metadata. `source` is a BARE FILENAME - generate.py applies Path().name. */
export interface Source {
  citation: number;
  id: number | null;
  source: string;
  page_numbers: number[];
  headings: string[];
}

/** `source` here is the FULL absolute path, and is document identity. Display via basename(). */
export interface ChunkMetadata {
  chunk_index: number;
  total_chunks: number;
  source: string;
  page_numbers: number[];
  headings: string[];
}

export interface Chunk {
  id: number;
  content: string;
  metadata: ChunkMetadata;
  /** 1-based position after fusion. rank === the citation number. */
  rank: number;
  /** Reciprocal-rank-fusion score, ~0.016-0.033. NOT a confidence. Never render as a %. */
  rrf_score: number;
}

export interface AnswerResponse {
  answer: string;
  sources: Source[];
  model: string;
  chunks: Chunk[];
}

export interface HealthResponse {
  status: string;
  chunks: number;
}

/* ------------------------------------------------------------------ *
 * Client-only state
 * ------------------------------------------------------------------ */

export type MessageStatus = "streaming" | "done" | "error";

export interface UserMessage {
  id: string;
  role: "user";
  content: string;
}

export interface AssistantMessage {
  id: string;
  role: "assistant";
  /** Grows token by token while streaming. */
  content: string;
  status: MessageStatus;
  /** Arrives before any content, via the `sources` event. */
  sources: Source[];
  chunks: Chunk[];
  model?: string;
  error?: string;
  /** The question that produced this, so Retry does not need the message above. */
  query: string;
  /** True when the user stopped generation part way through. */
  aborted?: boolean;
}

export type ChatMessage = UserMessage | AssistantMessage;

/** Which passage the drawer is showing. The only state shared across panes. */
export interface CitationTarget {
  messageId: string;
  citation: number;
}
