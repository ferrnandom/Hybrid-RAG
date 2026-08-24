import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Read by screen readers; not shown. */
  description?: string;
  children: ReactNode;
}

/**
 * A panel that slides in from the right.
 *
 * Radix Dialog rather than a hand-rolled div: it brings the focus trap, the scroll lock,
 * Escape-to-close and the aria wiring, all of which are easy to get subtly wrong and
 * invisible when you do.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
}: SheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-overlay fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" />
        <Dialog.Content
          aria-describedby={description ? undefined : "sheet-no-description"}
          className={cn(
            "sheet-content bg-surface border-border fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l shadow-2xl",
            "sm:max-w-lg",
          )}
        >
          <header className="border-border flex items-start justify-between gap-4 border-b px-5 py-4">
            <div className="min-w-0">
              <Dialog.Title className="text-foreground text-sm font-semibold">
                {title}
              </Dialog.Title>
              {description ? (
                <Dialog.Description className="text-muted-foreground mt-1 text-xs">
                  {description}
                </Dialog.Description>
              ) : (
                <Dialog.Description id="sheet-no-description" className="sr-only">
                  {title}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close
              aria-label="Close"
              className="text-muted-foreground hover:bg-surface-muted hover:text-foreground focus-visible:ring-accent -mr-1 cursor-pointer rounded-md p-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <X className="h-4 w-4" />
            </Dialog.Close>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
