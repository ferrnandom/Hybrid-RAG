import { ChevronRight, FileText } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/cn";
import { formatHeadings, formatPages } from "@/lib/format";
import type { Source } from "@/types";

interface SourcesListProps {
  sources: Source[];
  onSelect: (citation: number) => void;
  activeCitation: number | null;
}

export function SourcesList({
  sources,
  onSelect,
  activeCitation,
}: SourcesListProps) {
  const [open, setOpen] = useState(false);
  if (sources.length === 0) return null;

  return (
    <section className="mt-4">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="text-muted-foreground hover:text-foreground focus-visible:ring-accent flex cursor-pointer items-center gap-1.5 rounded text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
      >
        <ChevronRight
          className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-90")}
        />
        {sources.length} {sources.length === 1 ? "source" : "sources"}
      </button>

      {open && (
        <ul className="mt-2 space-y-1">
          {sources.map((source) => {
            const pages = formatPages(source.page_numbers);
            const headings = formatHeadings(source.headings);

            return (
              <li key={source.citation}>
                <button
                  type="button"
                  onClick={() => onSelect(source.citation)}
                  className={cn(
                    "focus-visible:ring-accent flex w-full cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none",
                    activeCitation === source.citation
                      ? "border-accent/40 bg-accent-soft"
                      : "border-border bg-surface hover:bg-surface-muted",
                  )}
                >
                  <span className="bg-surface-muted text-muted-foreground mt-0.5 flex h-4 min-w-4 items-center justify-center rounded px-1 text-[0.65rem] font-semibold">
                    {source.citation}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="text-foreground flex items-center gap-1.5 text-xs font-medium">
                      <FileText className="h-3 w-3 shrink-0 opacity-60" />
                      <span className="truncate">{source.source}</span>
                    </span>

                    {(pages || headings) && (
                      <span className="text-muted-foreground mt-0.5 block truncate text-[0.7rem]">
                        {[pages, headings].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
