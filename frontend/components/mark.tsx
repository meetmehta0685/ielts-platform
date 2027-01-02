import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** A tick or a cross beside an answer. Decorative: say the same thing in words nearby. */
export function Mark({ correct, delay = 0, className }: { correct: boolean; delay?: number; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("mark size-5 shrink-0", correct ? "text-ink" : "text-accent", className)}
      style={{ "--d": `${delay}ms` } as CSSProperties}
    >
      {correct ? <path pathLength={1} d="M3.5 10.8 8 15 16.5 5" /> : <path pathLength={1} d="M5 5 15 15 M15 5 5 15" />}
    </svg>
  );
}

/** Work being marked or written: the band scale, looking for its place. */
export function Loader({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("loader flex h-6 w-24 items-center justify-between", className)}>
      {Array.from({ length: 17 }, (_, i) => (
        <span key={i} style={{ "--i": i } as CSSProperties} />
      ))}
    </span>
  );
}
