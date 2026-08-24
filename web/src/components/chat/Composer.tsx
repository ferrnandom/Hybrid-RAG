import { ArrowUp, Square } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import { Button } from "@/components/ui/Button";

const MAX_HEIGHT_PX = 200;

interface ComposerProps {
  onSend: (query: string) => void;
  onAbort: () => void;
  busy: boolean;
  /** Set from a suggestion click; typing takes over from there. */
  prefill?: string;
}

export function Composer({ onSend, onAbort, busy, prefill }: ComposerProps) {
  const [value, setValue] = useState("");
  const textarea = useRef<HTMLTextAreaElement | null>(null);

  /** Grow with the content, then scroll once it hits the cap. */
  const resize = useCallback(() => {
    const element = textarea.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, MAX_HEIGHT_PX)}px`;
  }, []);

  useEffect(() => {
    if (prefill === undefined) return;
    setValue(prefill);
    textarea.current?.focus();
  }, [prefill]);

  useEffect(resize, [value, resize]);

  const submit = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || busy) return;
    onSend(trimmed);
    setValue("");
  }, [busy, onSend, value]);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends; Shift+Enter is a newline. IME composition must never send early.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className="border-border bg-surface/80 border-t backdrop-blur">
      <div className="mx-auto w-full max-w-3xl px-4 py-3">
        <div className="border-border bg-surface focus-within:border-accent/50 flex items-end gap-2 rounded-2xl border p-2 transition-colors">
          <textarea
            ref={textarea}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder="Ask about your documents…"
            aria-label="Ask about your documents"
            className="text-foreground placeholder:text-muted-foreground max-h-[200px] flex-1 resize-none bg-transparent px-2 py-1.5 text-[0.9375rem] leading-6 outline-none"
          />

          {busy ? (
            <Button
              variant="outline"
              size="icon"
              onClick={onAbort}
              aria-label="Stop generating"
              title="Stop generating"
              className="rounded-full"
            >
              <Square className="h-3 w-3 fill-current" />
            </Button>
          ) : (
            <Button
              variant="primary"
              size="icon"
              onClick={submit}
              disabled={value.trim().length === 0}
              aria-label="Send"
              title="Send"
              className="rounded-full"
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
          )}
        </div>

        <p className="text-muted-foreground mt-2 text-center text-[0.7rem]">
          Answers come only from your indexed documents. Enter to send, Shift+Enter
          for a new line.
        </p>
      </div>
    </div>
  );
}
