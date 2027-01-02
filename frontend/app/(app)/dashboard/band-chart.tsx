"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Booklet } from "@/components/paper";
import { formatBand } from "@/lib/bands";
import type { AttemptRecord } from "@/lib/records";
import { formatDate } from "@/lib/utils";

/**
 * The latest attempts in the order they were sat, against the target. Bands on different papers don't follow from each
 * other, so a line only ever joins the attempts at one paper: the one being looked at.
 * Each point opens the attempt it stands for. There is no pointing with a finger, so there the first tap names it.
 */
export function BandChart({ attempts, target }: { attempts: AttemptRecord[]; target: number }) {
  const [pointed, setPointed] = useState<number | null>(null);
  /** The point last tapped. Unlike the pointed one it stays, so that its name can be tapped too. */
  const [tapped, setTapped] = useState<number | null>(null);
  const naming = useRef(false);
  const lowest = Math.max(0, Math.min(4, ...attempts.map((a) => Math.floor(a.band))));
  const x = (i: number) => (attempts.length === 1 ? 50 : ((i + 0.5) / attempts.length) * 100);
  const y = (band: number) => ((9 - band) / (9 - lowest)) * 100;
  const at = pointed ?? tapped ?? attempts.length - 1;
  const shown = attempts[at];

  return (
    <div>
      {/* The same place as the point, which is the one for the keyboard and for screen readers. */}
      <Link
        href={shown.href}
        aria-hidden
        tabIndex={-1}
        className="group/shown mb-2 flex min-h-11 items-center justify-between gap-4 text-[15px]"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <Booklet paper={shown.module} />
          <span className="truncate underline decoration-transparent underline-offset-4 transition-colors group-hover/shown:decoration-control pointer-coarse:decoration-control">
            {shown.title}
          </span>
          <span className="shrink-0 text-soft">{formatDate(shown.date)}</span>
        </span>
        <span className="shrink-0 font-semibold">{formatBand(shown.band)}</span>
      </Link>
      <div className="grid grid-cols-[minmax(0,1fr)_28px]">
        <div className="relative h-[200px]">
          <div aria-hidden className="absolute inset-x-0 border-t border-accent" style={{ top: `${y(target)}%` }} />
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute size-full overflow-visible">
            <polyline
              key={shown.module}
              data-paper={shown.module}
              points={attempts.flatMap((a, i) => (a.module === shown.module ? `${x(i)},${y(a.band)}` : [])).join(" ")}
              fill="none"
              className="animate-settle stroke-mid"
              strokeWidth={2}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <ol>
            {attempts.map((attempt, i) => (
              <li key={attempt.href} data-paper={attempt.module}>
                <Link
                  href={attempt.href}
                  aria-label={`Band ${formatBand(attempt.band)}, ${attempt.title}, ${formatDate(attempt.date)}`}
                  onPointerEnter={(event) => event.pointerType !== "touch" && setPointed(i)}
                  onPointerLeave={() => setPointed(null)}
                  onPointerDown={(event) => {
                    naming.current = event.pointerType === "touch" && i !== at;
                  }}
                  onClick={(event) => {
                    if (!naming.current) return;
                    naming.current = false;
                    event.preventDefault();
                    setTapped(i);
                  }}
                  onFocus={() => setPointed(i)}
                  onBlur={() => setPointed(null)}
                  // The whole column can be pressed, not only the point.
                  className="absolute inset-y-0 -translate-x-1/2 rounded-md"
                  style={{ left: `${x(i)}%`, width: `${100 / attempts.length}%` }}
                >
                  <span
                    data-at={i === at || undefined}
                    className="absolute left-1/2 size-[9px] -translate-1/2 rounded-full bg-tone ring-3 ring-page transition-[scale] duration-150 data-at:scale-145"
                    style={{ top: `${y(attempt.band)}%` }}
                  />
                </Link>
              </li>
            ))}
          </ol>
        </div>
        <div aria-hidden className="relative text-right text-[13px] text-soft tabular-nums">
          {Array.from({ length: 9 - lowest + 1 }, (_, i) => lowest + i)
            .filter((band) => Math.abs(y(band) - y(target)) > 9 && (9 - lowest <= 5 || (band - lowest) % 2 === 0))
            .map((band) => (
              <span key={band} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(band)}%` }}>
                {band}
              </span>
            ))}
          <span className="absolute right-0 -translate-y-1/2 font-semibold text-accent" style={{ top: `${y(target)}%` }}>
            {formatBand(target)}
          </span>
        </div>
      </div>
    </div>
  );
}
