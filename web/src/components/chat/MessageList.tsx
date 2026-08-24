import { ArrowDown } from "lucide-react";

import { AssistantMessage } from "@/components/chat/AssistantMessage";
import { UserMessage } from "@/components/chat/UserMessage";
import { EmptyState } from "@/components/chat/states/EmptyState";
import { useAutoScroll } from "@/hooks/useAutoScroll";
import type { ChatMessage, CitationTarget } from "@/types";

interface MessageListProps {
  messages: ChatMessage[];
  target: CitationTarget | null;
  onSelectCitation: (messageId: string, citation: number) => void;
  onRetry: (messageId: string) => void;
  onPickSuggestion: (question: string) => void;
}

/** The only scrolling element on the page. */
export function MessageList({
  messages,
  target,
  onSelectCitation,
  onRetry,
  onPickSuggestion,
}: MessageListProps) {
  // Keyed on total length so every arriving token re-triggers the follow.
  const streamedLength = messages.reduce(
    (total, message) => total + message.content.length,
    0,
  );
  const { ref, pinned, handleScroll, scrollToBottom } =
    useAutoScroll<HTMLElement>(streamedLength);

  if (messages.length === 0) {
    return (
      <main className="h-full overflow-y-auto">
        <EmptyState onPick={onPickSuggestion} />
      </main>
    );
  }

  return (
    <div className="relative h-full">
      <main
        ref={ref}
        onScroll={handleScroll}
        className="h-full overflow-y-auto"
        aria-live="polite"
      >
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-7 px-4 py-6">
          {messages.map((message) =>
            message.role === "user" ? (
              <UserMessage key={message.id} content={message.content} />
            ) : (
              <AssistantMessage
                key={message.id}
                message={message}
                activeCitation={
                  target?.messageId === message.id ? target.citation : null
                }
                onSelectCitation={onSelectCitation}
                onRetry={onRetry}
              />
            ),
          )}
        </div>
      </main>

      {!pinned && (
        <button
          type="button"
          onClick={() => scrollToBottom()}
          aria-label="Scroll to latest"
          className="border-border bg-surface text-muted-foreground hover:text-foreground absolute bottom-4 left-1/2 flex h-8 w-8 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full border shadow-md transition-colors"
        >
          <ArrowDown className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
