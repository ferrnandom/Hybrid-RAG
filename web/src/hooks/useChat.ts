import { useCallback, useRef, useState } from "react";

import * as api from "@/api";
import { messageId } from "@/lib/format";
import type {
  AssistantMessage,
  ChatMessage,
  Chunk,
  Source,
} from "@/types";

export type ChatStatus = "idle" | "streaming";

export interface UseChat {
  messages: ChatMessage[];
  status: ChatStatus;
  send: (query: string) => void;
  retry: (id: string) => void;
  abort: () => void;
  clear: () => void;
}

/**
 * All chat state lives here. App.tsx composes; it does not compute.
 *
 * The one genuinely subtle thing in this file is the functional setState form. With a
 * token arriving every few milliseconds, `setMessages([...messages, x])` closes over the
 * state as it was when the handler was created and silently drops most of them. Every
 * update below therefore takes `prev`.
 */
export function useChat(): UseChat {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const controller = useRef<AbortController | null>(null);

  // Derived, not stored. The `done` event lands a beat before the HTTP response actually
  // closes; a separate status flag would leave the composer showing Stop in that window.
  // The message list is the single source of truth for whether anything is in flight.
  const status: ChatStatus = messages.some(
    (message) => message.role === "assistant" && message.status === "streaming",
  )
    ? "streaming"
    : "idle";

  /** Patch one assistant message in place, by id. */
  const patch = useCallback(
    (id: string, changes: Partial<AssistantMessage>) => {
      setMessages((prev) =>
        prev.map((message) =>
          message.id === id && message.role === "assistant"
            ? { ...message, ...changes }
            : message,
        ),
      );
    },
    [],
  );

  const run = useCallback(
    (query: string, assistantId: string) => {
      controller.current?.abort();
      const ac = new AbortController();
      controller.current = ac;

      api
        .askStream(
          query,
          {
            onSources: (sources: Source[], chunks: Chunk[]) =>
              patch(assistantId, { sources, chunks }),

            // Append rather than replace, and always from `prev`.
            onToken: (text: string) =>
              setMessages((prev) =>
                prev.map((message) =>
                  message.id === assistantId && message.role === "assistant"
                    ? { ...message, content: message.content + text }
                    : message,
                ),
              ),

            onDone: (model: string) =>
              patch(assistantId, { status: "done", model }),

            onError: (detail: string) =>
              patch(assistantId, { status: "error", error: detail }),
          },
          undefined,
          ac.signal,
        )
        .catch((error: unknown) => {
          if (ac.signal.aborted) return; // the user pressed stop; not a failure
          patch(assistantId, {
            status: "error",
            error:
              error instanceof Error
                ? error.message
                : "Could not reach the API. Is it running on port 8000?",
          });
        })
        .finally(() => {
          if (controller.current === ac) controller.current = null;
        });
    },
    [patch],
  );

  const send = useCallback(
    (query: string) => {
      const trimmed = query.trim();
      if (!trimmed) return;

      const assistantId = messageId();
      setMessages((prev) => [
        ...prev,
        { id: messageId(), role: "user", content: trimmed },
        {
          id: assistantId,
          role: "assistant",
          content: "",
          status: "streaming",
          sources: [],
          chunks: [],
          query: trimmed,
        },
      ]);
      run(trimmed, assistantId);
    },
    [run],
  );

  /** Re-ask the question that produced a failed answer, reusing its slot. */
  const retry = useCallback(
    (id: string) => {
      const target = messages.find(
        (message): message is AssistantMessage =>
          message.id === id && message.role === "assistant",
      );
      if (!target) return;

      patch(id, {
        content: "",
        status: "streaming",
        sources: [],
        chunks: [],
        error: undefined,
        aborted: undefined,
      });
      run(target.query, id);
    },
    [messages, patch, run],
  );

  /** Stop generating but keep what already arrived, marked incomplete. */
  const abort = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    setMessages((prev) =>
      prev.map((message) =>
        message.role === "assistant" && message.status === "streaming"
          ? { ...message, status: "done", aborted: true }
          : message,
      ),
    );
  }, []);

  const clear = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    setMessages([]);
  }, []);

  return { messages, status, send, retry, abort, clear };
}
