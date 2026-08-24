/**
 * TRANSPORT ONLY. No React in this file, ever.
 *
 * Every request the app makes lives here. This is the most reusable thing in the project -
 * the same shape works against any HTTP backend.
 */

import type {
  AnswerResponse,
  Chunk,
  HealthResponse,
  Source,
} from "@/types";

/** Empty string in production, where FastAPI serves this build from its own origin. */
const API_URL: string = import.meta.env.VITE_API_URL ?? "";

/**
 * FastAPI reports errors in two different shapes and a client that assumes one renders
 * "[object Object]" to a user. HTTPException gives `detail` as a string; 422 validation
 * errors give it as an array of objects.
 */
function normalizeError(body: unknown, status: number): string {
  if (body && typeof body === "object" && "detail" in body) {
    const detail = (body as { detail: unknown }).detail;

    if (typeof detail === "string") return detail;

    if (Array.isArray(detail)) {
      const messages = detail
        .map((item) =>
          item && typeof item === "object" && "msg" in item
            ? String((item as { msg: unknown }).msg)
            : null,
        )
        .filter((msg): msg is string => msg !== null);
      if (messages.length > 0) return messages.join("; ");
    }
  }
  return `Request failed (HTTP ${status})`;
}

/** fetch does NOT throw on 4xx/5xx, so every response is checked explicitly. */
async function raiseForStatus(res: Response): Promise<never> {
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    /* an error page that is not JSON - fall through to the status message */
  }
  throw new Error(normalizeError(body, res.status));
}

async function postJSON(
  path: string,
  payload: unknown,
  signal?: AbortSignal,
): Promise<Response> {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  if (!res.ok) await raiseForStatus(res);
  return res;
}

export async function health(signal?: AbortSignal): Promise<HealthResponse> {
  const res = await fetch(`${API_URL}/health`, { signal });
  if (!res.ok) await raiseForStatus(res);
  return (await res.json()) as HealthResponse;
}

/** Retrieval and a cited answer, in one blocking call. */
export async function ask(
  query: string,
  topK?: number,
  signal?: AbortSignal,
): Promise<AnswerResponse> {
  const res = await postJSON("/answer", { query, top_k: topK }, signal);
  return (await res.json()) as AnswerResponse;
}

/** Retrieval only - no chat call, no generation cost. */
export async function search(
  query: string,
  topK?: number,
  signal?: AbortSignal,
): Promise<Chunk[]> {
  const res = await postJSON("/search", { query, top_k: topK }, signal);
  return (await res.json()) as Chunk[];
}

export interface StreamHandlers {
  onSources: (sources: Source[], chunks: Chunk[]) => void;
  onToken: (text: string) => void;
  onDone: (model: string) => void;
  onError: (detail: string) => void;
}

/**
 * The same answer, streamed.
 *
 * fetch rather than EventSource: EventSource only issues GET requests and this endpoint is
 * a POST. That means parsing the SSE framing by hand, which is the point of the buffering
 * below.
 */
export async function askStream(
  query: string,
  handlers: StreamHandlers,
  topK?: number,
  signal?: AbortSignal,
): Promise<void> {
  const res = await postJSON("/answer/stream", { query, top_k: topK }, signal);
  if (!res.body) throw new Error("The server returned an empty stream.");

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();

  // Network chunks do NOT align with event boundaries: one read can deliver half an event,
  // or three and a half. Everything after the last blank line is an incomplete tail that
  // has to wait for the next read.
  let buffer = "";

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += value;

      let boundary = buffer.indexOf("\n\n");
      while (boundary !== -1) {
        const raw = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        dispatch(raw, handlers);
        boundary = buffer.indexOf("\n\n");
      }
    }
    if (buffer.trim()) dispatch(buffer, handlers); // a stream that ended without its blank line
  } finally {
    reader.releaseLock();
  }
}

function dispatch(raw: string, handlers: StreamHandlers): void {
  let event = "message";
  const dataLines: string[] = [];

  for (const line of raw.split("\n")) {
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
    // anything else (": ping", stray whitespace) is ignored by design
  }
  if (dataLines.length === 0) return;

  let payload: unknown;
  try {
    payload = JSON.parse(dataLines.join("\n"));
  } catch {
    return; // a malformed event should not take down a good stream
  }

  switch (event) {
    case "sources": {
      const { sources, chunks } = payload as {
        sources: Source[];
        chunks: Chunk[];
      };
      handlers.onSources(sources ?? [], chunks ?? []);
      break;
    }
    case "token": {
      const { text } = payload as { text: string };
      if (text) handlers.onToken(text);
      break;
    }
    case "done": {
      const { model } = payload as { model: string };
      handlers.onDone(model ?? "");
      break;
    }
    case "error": {
      const { detail } = payload as { detail: string };
      handlers.onError(detail ?? "The server reported an error.");
      break;
    }
  }
}
