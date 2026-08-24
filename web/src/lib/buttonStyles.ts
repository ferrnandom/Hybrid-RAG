import { cn } from "@/lib/cn";

export type Variant = "primary" | "ghost" | "outline";
export type Size = "sm" | "md" | "icon";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-accent text-accent-foreground hover:opacity-90 disabled:opacity-40",
  ghost:
    "text-muted-foreground hover:bg-surface-muted hover:text-foreground disabled:opacity-40",
  outline:
    "border border-border bg-surface text-foreground hover:bg-surface-muted disabled:opacity-40",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 gap-1.5 px-3 text-xs",
  md: "h-10 gap-2 px-4 text-sm",
  icon: "h-9 w-9",
};

/**
 * Shared by `Button` and `IconLink`, so a `<button>` and an `<a>` can look identical without
 * either one pretending to be the other. An anchor that opens a URL must stay an anchor -
 * middle-click, "copy link address" and the status bar all come from the element, not the
 * styling. It lives in `lib/` rather than beside `Button` so that file exports only
 * components and fast refresh keeps working.
 */
export function buttonClasses(
  variant: Variant = "outline",
  size: Size = "md",
  className?: string,
): string {
  return cn(
    "inline-flex cursor-pointer items-center justify-center rounded-lg font-medium transition-colors",
    "focus-visible:ring-accent focus-visible:ring-2 focus-visible:ring-offset-2",
    "focus-visible:ring-offset-background focus-visible:outline-none",
    "disabled:cursor-not-allowed",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}
