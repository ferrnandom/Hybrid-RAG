import { cn } from "@/lib/cn";

interface CitationChipProps {
  citation: number;
  onSelect: (citation: number) => void;
  active?: boolean;
}

/**
 * A real <button>, not a styled span. A span with onClick cannot be reached by keyboard
 * and does not exist to a screen reader.
 */
export function CitationChip({
  citation,
  onSelect,
  active = false,
}: CitationChipProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(citation)}
      aria-label={`Show source ${citation}`}
      className={cn(
        "ml-[0.12em] inline-flex cursor-pointer items-center justify-center rounded-[3px]",
        "px-[0.3em] py-[0.1em] align-super text-[0.62rem] leading-none font-semibold transition-colors",
        "focus-visible:ring-accent focus-visible:ring-2 focus-visible:outline-none",
        active
          ? "bg-accent text-accent-foreground"
          : "bg-accent-soft text-accent hover:bg-accent hover:text-accent-foreground",
      )}
    >
      {citation}
    </button>
  );
}
