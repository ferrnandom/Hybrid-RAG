import type { ReactNode } from "react";

interface AppShellProps {
  header: ReactNode;
  children: ReactNode;
  composer: ReactNode;
}

/**
 * The whole layout, and one rule: the page body never scrolls - only the message list does.
 *
 * `min-h-0` on the middle row is not optional. Without it a grid child refuses to shrink
 * below its content, the middle row grows past the viewport, and the entire page scrolls
 * with the header and composer sliding away. It is the most common layout bug in chat UIs.
 */
export function AppShell({ header, children, composer }: AppShellProps) {
  return (
    <div className="bg-background grid h-full grid-rows-[auto_1fr_auto] overflow-hidden">
      {header}
      <div className="min-h-0">{children}</div>
      {composer}
    </div>
  );
}
