import { MODULES, type Module } from "@/lib/bands";
import { cn } from "@/lib/utils";

/** A paper's booklet in miniature, in its own colour. The full mock is all four in a pile. Decorative: name the paper beside it. */
export function Booklet({ paper, className }: { paper: Module | "Full mock"; className?: string }) {
  return (
    <span aria-hidden className={cn("flex h-3.5 w-[11px] shrink-0 flex-col overflow-hidden rounded-[2.5px]", className)}>
      {(paper === "Full mock" ? MODULES : [paper]).map((module) => (
        <span key={module} data-paper={module} className="flex-1 bg-mid" />
      ))}
    </span>
  );
}

/** The paper an address belongs to, if any. */
export const paperAt = (path: string): Module | undefined => MODULES.find((module) => path.startsWith(`/${module.toLowerCase()}`));
