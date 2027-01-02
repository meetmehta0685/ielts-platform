"use client";

import { useState, type ReactNode } from "react";
import { Ruler } from "@/components/band";
import { toast } from "@/components/ui/toasts";
import { formatBand, MODULES } from "@/lib/bands";
import { cn } from "@/lib/utils";

export type Standing = { best: number | null; target: number | null };

/** The page before a paper opens: what it is, which one to sit, and what to know first, all on the paper's own colour. */
export function Cover({
  title,
  facts,
  notes,
  standing,
  action,
  children,
}: {
  title: string;
  /** Said in one line under the title, such as the time allowed. */
  facts: string[];
  notes: string[];
  /** Where the learner is on this paper. Without it the cover is plain white, as the full mock's is. */
  standing?: Standing;
  action: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className={cn("flex min-h-[calc(100dvh-116px)] flex-col lg:min-h-dvh", standing && "on-stock")}>
      <div className="mx-auto grid w-full max-w-[1200px] flex-1 content-start gap-x-16 gap-y-9 px-5 pt-8 pb-10 sm:px-10 lg:pt-14 xl:grid-cols-[minmax(0,1fr)_460px] xl:grid-rows-[auto_1fr] xl:px-14">
        <div>
          <h1 className="display -ml-[0.05em] text-[64px] sm:text-[96px] xl:text-[124px]">{title}</h1>
          <p className="mt-4 flex flex-wrap gap-x-1.5 text-[18px] sm:mt-6 sm:text-[21px]">
            {facts.map((fact, i) => (
              <span key={fact}>
                {fact}
                {i < facts.length - 1 && ","}
              </span>
            ))}
          </p>
        </div>
        <div className={cn("xl:row-span-2 xl:self-start", standing && "sheet px-5 pt-1 max-lg:-mx-1 sm:px-7 sm:pt-3")}>
          {children}
          <div
            className={cn(
              "flex flex-col py-4 max-lg:sticky max-lg:bottom-[calc(60px+env(safe-area-inset-bottom))] max-lg:bg-page sm:pt-5 sm:pb-6",
              standing && "max-lg:-mx-1 max-lg:px-1",
            )}
          >
            {action}
          </div>
        </div>
        <ul className="flex max-w-[46ch] flex-col gap-2 text-[16px] leading-relaxed text-pretty text-soft">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </div>
      {standing && (
        <div className="mx-auto w-full max-w-[1200px] px-5 pb-8 sm:px-10 lg:pb-12 xl:px-14">
          <p className="mb-4 text-[16px] font-medium">
            {standing.best === null ? `Your first ${title} band goes here.` : `Your best so far, ${formatBand(standing.best)}.`}
            {standing.target !== null && ` You need ${formatBand(standing.target)}.`}
          </p>
          <Ruler
            band={standing.best}
            target={standing.target ?? undefined}
            from={Math.max(0, Math.min(4, Math.floor(standing.best ?? 4)))}
            className="h-12 sm:h-16"
          />
        </div>
      )}
    </div>
  );
}

/** A cover that lifts away to show the paper already lying under it. `cover` gets the function that opens it. */
export function Reveal({
  cover,
  paper,
  stock = true,
}: {
  cover: (open: () => void) => ReactNode;
  paper: ReactNode;
  /** Whether the cover is in the paper's colour. */
  stock?: boolean;
}) {
  const [open, setOpen] = useState<{ from: number } | null>(null);
  const [gone, setGone] = useState(false);

  const lift = () => {
    // An offer to bring back an old paper would lie over the new one.
    toast.dismiss();
    setOpen({ from: window.scrollY });
  };

  if (!open) return cover(lift);
  return (
    <>
      {paper}
      {!gone && (
        <div
          aria-hidden
          inert
          onAnimationEnd={(event) => event.target === event.currentTarget && setGone(true)}
          className={cn(
            "lift pointer-events-none fixed inset-0 z-50 overflow-hidden bg-page lg:pl-[232px]",
            stock ? "on-stock" : "shadow-[0_12px_40px_rgb(0_0_0/0.22)]",
          )}
        >
          <div className="max-lg:pt-14" style={{ marginTop: -open.from }}>
            {cover(() => {})}
          </div>
          {/* A white cover on a white paper needs an edge to be seen leaving: the four papers it holds. */}
          {!stock && (
            <div className="absolute inset-x-0 bottom-0 z-50 flex h-2.5">
              {MODULES.map((module) => (
                <span key={module} data-paper={module} className="flex-1 bg-mid" />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
