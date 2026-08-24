/** Shown where the answer will appear - not a spinner in the middle of nowhere. */
export function Thinking() {
  return (
    <div
      className="text-muted-foreground flex items-center gap-2 text-sm"
      role="status"
      aria-live="polite"
    >
      <span className="flex gap-1">
        <Dot delay="0ms" />
        <Dot delay="150ms" />
        <Dot delay="300ms" />
      </span>
      Searching your documents…
    </div>
  );
}

function Dot({ delay }: { delay: string }) {
  return (
    <span
      className="bg-muted-foreground h-1.5 w-1.5 animate-bounce rounded-full"
      style={{ animationDelay: delay }}
    />
  );
}
