"use client";

import { Fragment, useEffect, useRef, useState, type MouseEvent } from "react";
import { IconChevronLeft, IconChevronRight, IconX } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { useSeen } from "@/hooks/use-seen";
import { fresh } from "@/lib/fresh";
import { applyCorrections, type Change, type Correction, type MarkedPhrase } from "@/lib/marking";
import { cn } from "@/lib/utils";

/**
 * An essay as the examiner hands it back: struck through and corrected, with a numbered note for
 * each mark. Choosing a mark shows its note and choosing a note shows its mark. Where the notes don't fit beside
 * the essay, the chosen one is held at the foot of the screen while the essay is in view.
 * With an `id`, the corrections are only written in front of the learner the first time after marking.
 */
export function MarkedScript({
  id,
  essay,
  corrections,
  compact,
}: {
  id?: string;
  essay: string;
  corrections: Correction[];
  compact?: boolean;
}) {
  const [paper, seen] = useSeen<HTMLDivElement>(compact ? 0.5 : 0.05);
  const [written] = useState(() => id !== undefined && !fresh.has(id));
  useEffect(() => {
    if (id && seen) fresh.delete(id);
  }, [id, seen]);
  const [current, setCurrent] = useState<number | null>(null);
  const notes = useRef<HTMLOListElement>(null);

  const { pieces, unplaced } = applyCorrections(essay, corrections);
  const ordered = pieces.filter((piece) => typeof piece !== "string");

  const choose = (index: number, from: "text" | "note" | "step") => {
    setCurrent(index);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior = still ? "auto" : "smooth";
    // Only as far as it takes to see the mark, so the buttons stay under the pointer. Its margins keep it clear of the note below.
    paper.current?.querySelector(`[data-mark="${index}"]`)?.scrollIntoView({ block: "nearest", behavior });
    // Only the list scrolls to the note, never the page.
    const note = notes.current?.children[index] as HTMLElement | undefined;
    if (from !== "note" && note) notes.current!.scrollTo({ top: note.offsetTop - 24, behavior });
  };
  const step = (by: number) =>
    choose(current === null ? (by > 0 ? 0 : ordered.length - 1) : (current + by + ordered.length) % ordered.length, "step");
  const steps = ordered.length > 1 && (
    <>
      <Button variant="ghost" size="icon" aria-label="Previous note" onClick={() => step(-1)}>
        <IconChevronLeft aria-hidden />
      </Button>
      <Button variant="ghost" size="icon" aria-label="Next note" onClick={() => step(1)}>
        <IconChevronRight aria-hidden />
      </Button>
    </>
  );
  const onMark = (event: MouseEvent, index: number) => {
    event.preventDefault();
    choose(index, "text");
  };

  return (
    <div className={cn("grid gap-x-14 gap-y-8", ordered.length + unplaced.length > 0 && "lg:grid-cols-[minmax(0,1fr)_300px]")}>
      <div ref={paper} className={cn(written ? "written" : !seen && "not-yet")}>
        <p
          className={cn(
            "paper-text leading-[1.9] wrap-anywhere whitespace-pre-wrap",
            compact ? "text-[19px] sm:text-[22px]" : "max-w-[66ch]",
          )}
        >
          {pieces.map((piece, i) => {
            if (typeof piece === "string") return piece;
            const index = ordered.indexOf(piece);
            return (
              <a
                key={i}
                href={`#note-${index + 1}`}
                data-mark={index}
                aria-current={current === index || undefined}
                onClick={(event) => onMark(event, index)}
                className="fix max-lg:scroll-mt-32 max-lg:scroll-mb-80 lg:scroll-my-24"
                style={
                  {
                    "--d": `${Math.min(index, 12) * 130 + 150}ms`,
                  } as React.CSSProperties
                }
              >
                {piece.parts.map((part, n) => (
                  <Fragment key={n}>
                    {n > 0 && " "}
                    {typeof part === "string" ? (
                      part
                    ) : (
                      <>
                        {part.from && <del>{part.from}</del>}
                        {part.from && part.to && " "}
                        {part.to && <ins>{part.to}</ins>}
                      </>
                    )}
                  </Fragment>
                ))}
                <sup>{index + 1}</sup>
              </a>
            );
          })}
        </p>
        {current !== null && (
          <div
            role="status"
            className={cn(
              "sheet sticky z-10 mt-4 animate-settle p-4 pt-1.5 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_10px_32px_rgb(0_0_0/0.14)] lg:hidden print:hidden",
              compact ? "bottom-4" : "bottom-[calc(72px+env(safe-area-inset-bottom))]",
            )}
          >
            <div className="-mr-2.5 flex items-center">
              <p className="mr-auto text-[14px] text-soft">
                Note {current + 1} of {ordered.length}
              </p>
              {steps}
              <Button variant="ghost" size="icon" aria-label="Close the note" onClick={() => setCurrent(null)}>
                <IconX aria-hidden />
              </Button>
            </div>
            <div
              key={current}
              className="max-h-[30dvh] min-h-[4.2em] animate-settle overflow-y-auto text-[16px] leading-snug wrap-anywhere"
            >
              <Note {...ordered[current]} />
            </div>
          </div>
        )}
      </div>

      {ordered.length + unplaced.length > 0 && (
        <aside aria-label="The marker’s notes" className="relative border-t">
          <div className={cn("flex flex-col", !compact && "lg:sticky lg:top-0 lg:max-h-dvh")}>
            {ordered.length > 0 && (
              <div className="flex h-14 shrink-0 items-center justify-between -mr-3">
                <h3 className="text-[15px] font-medium">{ordered.length === 1 ? "1 note" : `${ordered.length} notes`}</h3>
                <div className={cn("flex print:hidden", current !== null && "max-lg:invisible")}>{steps}</div>
              </div>
            )}
            <ol ref={notes} className="relative -mx-3 min-h-0 overflow-y-auto overscroll-contain empty:hidden">
              {ordered.map((note, i) => (
                <li key={i} id={`note-${i + 1}`}>
                  <button
                    type="button"
                    aria-current={current === i || undefined}
                    onClick={() => choose(i, "note")}
                    className="grid w-full grid-cols-[22px_minmax(0,1fr)] rounded-cell px-3 py-2.5 text-left text-[15px] leading-snug transition-colors -outline-offset-2 hover:bg-wash aria-[current]:bg-wash"
                  >
                    <span className="text-accent tabular-nums">{i + 1}</span>
                    <span className="wrap-anywhere">
                      <Note {...note} />
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            {/* The marker quoted these a little differently from the essay, so there is no mark to point at. */}
            {unplaced.length > 0 && (
              <div className="shrink-0 pt-4 pb-2 print:break-inside-avoid">
                <h3 className="text-[15px] font-medium">Also worth knowing</h3>
                <ul className="mt-2 flex flex-col gap-3 text-[15px] leading-snug wrap-anywhere">
                  {unplaced.map((note, i) => (
                    <li key={i}>
                      <Note {...note} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}

function Note({ parts, explanation }: MarkedPhrase) {
  return (
    <>
      {parts.map((part, i) =>
        typeof part === "string" ? null : (
          <span key={i} className="block font-medium">
            <ChangeInWords {...part} />
          </span>
        ),
      )}
      {explanation && <span className="mt-0.5 block text-soft">{explanation}</span>}
    </>
  );
}

function ChangeInWords({ from, to }: Change) {
  if (!from) return <>Add “{to.trim()}”</>;
  if (!to) return <>Leave out “{from}”</>;
  return (
    <>
      <span className="sr-only">Change </span>
      {from} <span aria-hidden>→</span>
      <span className="sr-only"> to </span> {to}
    </>
  );
}
