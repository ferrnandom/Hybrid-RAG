import { useCallback, useMemo, useState } from "react";

import { Composer } from "@/components/chat/Composer";
import { MessageList } from "@/components/chat/MessageList";
import { AppShell } from "@/components/layout/AppShell";
import { Header } from "@/components/layout/Header";
import { SourceDrawer } from "@/components/sources/SourceDrawer";
import { useChat } from "@/hooks/useChat";
import { useHealth } from "@/hooks/useHealth";
import { useTheme } from "@/hooks/useTheme";
import type { AssistantMessage, CitationTarget } from "@/types";

/**
 * Composition root. It wires hooks to layout and owns exactly one piece of state itself:
 * which citation the drawer is showing - the only thing genuinely shared across panes.
 * Too small for Context, far too small for a state library.
 */
export default function App() {
  const chat = useChat();
  const health = useHealth();
  const { theme, toggle } = useTheme();

  const [target, setTarget] = useState<CitationTarget | null>(null);
  const [prefill, setPrefill] = useState<string | undefined>(undefined);

  const selectCitation = useCallback((messageId: string, citation: number) => {
    setTarget({ messageId, citation });
  }, []);

  const closeDrawer = useCallback(() => setTarget(null), []);

  const send = useCallback(
    (query: string) => {
      setTarget(null); // a new question invalidates the passage on screen
      chat.send(query);
    },
    [chat],
  );

  const drawerMessage = useMemo<AssistantMessage | null>(() => {
    if (!target) return null;
    const found = chat.messages.find(
      (message): message is AssistantMessage =>
        message.id === target.messageId && message.role === "assistant",
    );
    return found ?? null;
  }, [chat.messages, target]);

  return (
    <>
      <AppShell
        header={
          <Header
            health={health}
            theme={theme}
            onToggleTheme={toggle}
            canClear={chat.messages.length > 0}
            onNewChat={() => {
              chat.clear();
              setTarget(null);
            }}
          />
        }
        composer={
          <Composer
            onSend={send}
            onAbort={chat.abort}
            busy={chat.status === "streaming"}
            prefill={prefill}
          />
        }
      >
        <MessageList
          messages={chat.messages}
          target={target}
          onSelectCitation={selectCitation}
          onRetry={chat.retry}
          onPickSuggestion={(question) => setPrefill(question)}
        />
      </AppShell>

      <SourceDrawer
        message={drawerMessage}
        citation={target?.citation ?? null}
        onClose={closeDrawer}
      />
    </>
  );
}
