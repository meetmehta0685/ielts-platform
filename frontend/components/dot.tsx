import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A radio button, or a tick box with `check`. Filled by the checked input just before it. Children are the option's letter. */
export function Dot({ children, check, className }: { children?: ReactNode; check?: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      data-check={check || undefined}
      data-letter={children === undefined ? undefined : ""}
      className={cn("dot", className)}
    >
      {check ? (
        <svg viewBox="0 0 12 12">
          <path pathLength={1} d="M2 6.5 4.8 9.2 10 3.2" />
        </svg>
      ) : (
        children
      )}
    </span>
  );
}
