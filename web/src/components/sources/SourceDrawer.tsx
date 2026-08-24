import { SourceCard } from "@/components/sources/SourceCard";
import { Sheet } from "@/components/ui/Sheet";
import type { AssistantMessage } from "@/types";

interface SourceDrawerProps {
  message: AssistantMessage | null;
  citation: number | null;
  onClose: () => void;
}

/**
 * Resolution is an array index, not a search: citation n is sources[n - 1] and
 * chunks[n - 1], because generate.py and retrieval.py number the same list with
 * enumerate(..., start=1).
 */
export function SourceDrawer({
  message,
  citation,
  onClose,
}: SourceDrawerProps) {
  const open = message !== null && citation !== null;
  const source = open ? message.sources[citation - 1] : undefined;
  const chunk = open ? message.chunks[citation - 1] : undefined;

  return (
    <Sheet
      open={open && source !== undefined}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={`Source ${citation ?? ""}`}
      description="The passage this citation was generated from"
    >
      {source && <SourceCard source={source} chunk={chunk} />}
    </Sheet>
  );
}
