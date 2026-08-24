import type { ReactNode } from "react";

import { buttonClasses } from "@/lib/buttonStyles";
import type { Size, Variant } from "@/lib/buttonStyles";

interface IconLinkProps {
  href: string;
  /** Doubles as the tooltip and the accessible name - the icon itself carries no text. */
  label: string;
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string;
}

/** An external link wearing `Button`'s clothes. Always opens in a new tab. */
export function IconLink({
  href,
  label,
  children,
  variant = "ghost",
  size = "icon",
  className,
}: IconLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className={buttonClasses(variant, size, className)}
    >
      {children}
    </a>
  );
}
