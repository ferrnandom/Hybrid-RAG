import { FileText, Hash } from "lucide-react";

import { basename, formatHeadings, formatPages } from "@/lib/format";
import type { Chunk, Source } from "@/types";

interface SourceCardProps {
  source: Source;
  chunk: Chunk | undefined;
}

/**
 * The passage itself. This is the reason the UI exists: the proof behind a claim, rather
 * than a filename you have to take on faith.
 */
export function SourceCard({ source, chunk }: SourceCardProps) {
  const pages = formatPages(source.page_numbers);
  const headings = formatHeadings(source.headings);

  return (
    <div>
      <dl className="border-border bg-surface-muted mb-4 rounded-lg border px-3.5 py-3 text-xs">
        <div className="flex items-start gap-2">
          <FileText className="text-muted-foreground mt-0.5 h-3.5 w-3.5 shrink-0" />
          <div className="min-w-0">
            <dt className="sr-only">Document</dt>
            {/* basename(), never a rewritten metadata.source - that string is identity. */}
            <dd className="text-foreground font-medium break-words">
              {chunk ? basename(chunk.metadata.source) : source.source}
            </dd>
          </div>
        </div>

        {(pages || headings) && (
          <div className="text-muted-foreground mt-2 space-y-1 pl-[1.375rem]">
            {pages && (
              <div>
                <dt className="sr-only">Pages</dt>
                <dd>{pages}</dd>
              </div>
            )}
            {headings && (
              <div>
                <dt className="sr-only">Section</dt>
                <dd className="break-words">{headings}</dd>
              </div>
            )}
          </div>
        )}

        {chunk && (
          <div className="text-muted-foreground mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 pl-[1.375rem]">
            <span className="inline-flex items-center gap-1">
              <Hash className="h-3 w-3" />
              chunk {chunk.metadata.chunk_index + 1} of{" "}
              {chunk.metadata.total_chunks}
            </span>
            {/* Rank, not a percentage: rrf_score is ordinal arithmetic, not a confidence. */}
            <span>fused rank {chunk.rank}</span>
            <span className="font-mono">rrf {chunk.rrf_score.toFixed(4)}</span>
          </div>
        )}
      </dl>

      <h3 className="text-muted-foreground mb-2 text-[0.7rem] font-semibold tracking-wide uppercase">
        Passage
      </h3>

      {chunk ? (
        <p className="text-foreground border-border border-l-2 pl-3 text-sm leading-7 whitespace-pre-wrap">
          {chunk.content}
        </p>
      ) : (
        <p className="text-muted-foreground text-sm">
          The passage text was not returned with this answer.
        </p>
      )}
    </div>
  );
}
