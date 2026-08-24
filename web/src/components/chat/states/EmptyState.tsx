import { FileText } from "lucide-react";

/** Questions that actually work against this corpus of lecture notes. */
const SUGGESTIONS = [
  "How does backpropagation compute gradients?",
  "What is the difference between AdamW and SGD?",
  "Explain what an activation function does",
  "What does the pandas groupby method do?",
];

interface EmptyStateProps {
  onPick: (question: string) => void;
}

export function EmptyState({ onPick }: EmptyStateProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-4 text-center">
      <div className="border-border bg-surface mb-4 rounded-xl border p-3">
        <FileText className="text-muted-foreground h-5 w-5" />
      </div>

      <h2 className="text-foreground text-lg font-semibold">
        Ask your lecture notes
      </h2>
      <p className="text-muted-foreground mt-1.5 max-w-md text-sm leading-6">
        Answers come only from the indexed PDFs, and every claim carries a
        citation you can open to read the exact passage it came from.
      </p>

      <div className="mt-6 grid w-full max-w-xl gap-2 sm:grid-cols-2">
        {SUGGESTIONS.map((question) => (
          <button
            key={question}
            type="button"
            onClick={() => onPick(question)}
            className="border-border bg-surface text-muted-foreground hover:border-accent/40 hover:text-foreground focus-visible:ring-accent cursor-pointer rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            {question}
          </button>
        ))}
      </div>
    </div>
  );
}
