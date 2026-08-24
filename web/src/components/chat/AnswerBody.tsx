import {
  Children,
  cloneElement,
  isValidElement,
  useMemo,
  type ReactNode,
} from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { CitationChip } from "@/components/chat/CitationChip";
import { cn } from "@/lib/cn";
import { parseCitations } from "@/lib/citations";

interface AnswerBodyProps {
  content: string;
  /** How many sources exist. `[9]` with 3 sources stays plain text. */
  maxCitation: number;
  streaming: boolean;
  activeCitation: number | null;
  onSelectCitation: (citation: number) => void;
}

/**
 * Markdown first, citations second.
 *
 * Running the `[n]` regex over the raw answer and injecting HTML would mangle markdown and
 * open an XSS hole - the answer is model output and is treated as untrusted. So markdown is
 * rendered to React elements, and only then are the resulting TEXT NODES split into text
 * and citation chips.
 */
export function AnswerBody({
  content,
  maxCitation,
  streaming,
  activeCitation,
  onSelectCitation,
}: AnswerBodyProps) {
  const components = useMemo<Components>(() => {
    /** Walk rendered children, splitting strings and recursing through elements. */
    const decorate = (children: ReactNode, keyPrefix = "c"): ReactNode =>
      Children.map(children, (child, index) => {
        if (typeof child === "string") {
          const segments = parseCitations(child, maxCitation);
          if (segments.length === 1 && segments[0].kind === "text") return child;

          return segments.map((segment, i) =>
            segment.kind === "citation" ? (
              <CitationChip
                key={`${keyPrefix}-${index}-${i}`}
                citation={segment.citation}
                onSelect={onSelectCitation}
                active={activeCitation === segment.citation}
              />
            ) : (
              segment.value
            ),
          );
        }

        if (isValidElement(child)) {
          const type = child.type;
          // Never turn [1] inside code into a button - there it is literal text.
          if (type === "code" || type === "pre") return child;

          const props = child.props as { children?: ReactNode };
          if (props.children === undefined) return child;

          return cloneElement(
            child as React.ReactElement<{ children?: ReactNode }>,
            undefined,
            decorate(props.children, `${keyPrefix}-${index}`),
          );
        }

        return child;
      });

    return {
      p: ({ children }) => (
        <p className="mb-3 last:mb-0">{decorate(children)}</p>
      ),
      ul: ({ children }) => (
        <ul className="mb-3 list-disc space-y-1 pl-5 last:mb-0">{children}</ul>
      ),
      ol: ({ children }) => (
        <ol className="mb-3 list-decimal space-y-1 pl-5 last:mb-0">
          {children}
        </ol>
      ),
      li: ({ children }) => <li>{decorate(children)}</li>,
      h1: ({ children }) => (
        <h1 className="mt-4 mb-2 text-base font-semibold first:mt-0">
          {decorate(children)}
        </h1>
      ),
      h2: ({ children }) => (
        <h2 className="mt-4 mb-2 text-base font-semibold first:mt-0">
          {decorate(children)}
        </h2>
      ),
      h3: ({ children }) => (
        <h3 className="mt-3 mb-1.5 text-sm font-semibold first:mt-0">
          {decorate(children)}
        </h3>
      ),
      strong: ({ children }) => (
        <strong className="font-semibold">{decorate(children)}</strong>
      ),
      em: ({ children }) => <em className="italic">{decorate(children)}</em>,
      blockquote: ({ children }) => (
        <blockquote className="border-border text-muted-foreground mb-3 border-l-2 pl-3 last:mb-0">
          {children}
        </blockquote>
      ),
      a: ({ children, href }) => (
        <a
          href={href}
          target="_blank"
          rel="noreferrer noopener"
          className="text-accent underline underline-offset-2"
        >
          {children}
        </a>
      ),
      code: ({ className, children }) => {
        const isBlock = /language-/.test(className ?? "");
        if (isBlock) {
          return (
            <code className="font-mono text-[0.8rem] leading-relaxed">
              {children}
            </code>
          );
        }
        return (
          <code className="bg-surface-muted border-border rounded border px-1 py-0.5 font-mono text-[0.8rem]">
            {children}
          </code>
        );
      },
      pre: ({ children }) => (
        <pre className="bg-surface-muted border-border mb-3 overflow-x-auto rounded-lg border p-3 last:mb-0">
          {children}
        </pre>
      ),
      table: ({ children }) => (
        <div className="mb-3 overflow-x-auto last:mb-0">
          <table className="border-border w-full border-collapse border text-xs">
            {children}
          </table>
        </div>
      ),
      th: ({ children }) => (
        <th className="border-border bg-surface-muted border px-2 py-1 text-left font-semibold">
          {decorate(children)}
        </th>
      ),
      td: ({ children }) => (
        <td className="border-border border px-2 py-1 align-top">
          {decorate(children)}
        </td>
      ),
      hr: () => <hr className="border-border my-4" />,
    };
  }, [maxCitation, activeCitation, onSelectCitation]);

  return (
    <div
      className={cn(
        "text-foreground text-[0.9375rem] leading-7",
        streaming && "is-streaming",
      )}
    >
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </Markdown>
    </div>
  );
}
