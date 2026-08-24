import { Sparkles } from "lucide-react";

import { AnswerBody } from "@/components/chat/AnswerBody";
import { SourcesList } from "@/components/chat/SourcesList";
import { ErrorMessage } from "@/components/chat/states/ErrorMessage";
import { Thinking } from "@/components/chat/states/Thinking";
import type { AssistantMessage as AssistantMessageModel } from "@/types";

interface AssistantMessageProps {
  message: AssistantMessageModel;
  activeCitation: number | null;
  onSelectCitation: (messageId: string, citation: number) => void;
  onRetry: (messageId: string) => void;
}

/**
 * No bubble, full width, small icon on the left. The asymmetry with the user's bubble is
 * what makes an answer read as a document rather than a chat toy.
 */
export function AssistantMessage({
  message,
  activeCitation,
  onSelectCitation,
  onRetry,
}: AssistantMessageProps) {
  const streaming = message.status === "streaming";
  const waiting = streaming && message.content.length === 0;

  return (
    <article className="flex gap-3">
      <div className="border-border bg-surface mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border">
        <Sparkles className="text-muted-foreground h-3.5 w-3.5" />
      </div>

      <div className="min-w-0 flex-1">
        {waiting && <Thinking />}

        {message.content.length > 0 && (
          <AnswerBody
            content={message.content}
            maxCitation={message.sources.length}
            streaming={streaming}
            activeCitation={activeCitation}
            onSelectCitation={(citation) =>
              onSelectCitation(message.id, citation)
            }
          />
        )}

        {message.aborted && (
          <p className="text-muted-foreground mt-2 text-xs italic">
            Stopped before the answer finished.
          </p>
        )}

        {message.status === "error" && (
          <div className="mt-2">
            <ErrorMessage
              message={message.error ?? "Something went wrong."}
              onRetry={() => onRetry(message.id)}
            />
          </div>
        )}

        {message.status !== "error" && !streaming && (
          <SourcesList
            sources={message.sources}
            activeCitation={activeCitation}
            onSelect={(citation) => onSelectCitation(message.id, citation)}
          />
        )}
      </div>
    </article>
  );
}
