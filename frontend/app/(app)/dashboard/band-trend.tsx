import Link from "next/link";
import { formatBand } from "@/lib/bands";
import type { AttemptRecord } from "@/lib/records";
import { formatDate } from "@/lib/utils";

const TOP_BAND = 9;

/** Band per attempt, oldest first, against the target line. Each point opens the attempt it stands for. */
export function BandTrend({ attempts, target }: { attempts: AttemptRecord[]; target: number }) {
  const lowest = Math.max(0, Math.floor(Math.min(target, ...attempts.map((a) => a.band)) - 1));
  const gridlines = Array.from({ length: TOP_BAND - lowest + 1 }, (_, i) => lowest + i);
  // Positions are percentages of the plot, so the chart fits any width without measuring it.
  const x = (i: number) => ((i + 0.5) / attempts.length) * 100;
  const y = (band: number) => (1 - (band - lowest) / (TOP_BAND - lowest)) * 100;

  return (
    <div className="grid grid-cols-[24px_1fr] text-[13px] text-soft tabular-nums">
      <div aria-hidden className="relative">
        {gridlines.map((band) => (
          <span key={band} className="absolute -translate-y-1/2" style={{ top: `${y(band)}%` }}>
            {band}
          </span>
        ))}
      </div>
      <div className="relative h-[220px]">
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute size-full overflow-visible">
          <g fill="none" className="[&>*]:[vector-effect:non-scaling-stroke]">
            {gridlines.map((band) => (
              <path key={band} d={`M0 ${y(band)}H100`} className="stroke-border" />
            ))}
            <path d={`M0 ${y(target)}H100`} strokeDasharray="4 4" className="stroke-soft" />
            <polyline
              points={attempts.map((a, i) => `${x(i)},${y(a.band)}`).join(" ")}
              strokeWidth={2}
              className="stroke-brand"
            />
          </g>
        </svg>
        <span className="absolute right-0 -translate-y-full bg-panel pb-0.5" style={{ top: `${y(target)}%` }}>
          Target {formatBand(target)}
        </span>
        <ol>
          {attempts.map((attempt, i) => (
            <li key={attempt.href} className="absolute" style={{ left: `${x(i)}%`, top: `${y(attempt.band)}%` }}>
              <Link
                href={attempt.href}
                aria-label={`Band ${formatBand(attempt.band)}, ${attempt.title}, ${formatDate(attempt.date)}`}
                className="group absolute flex size-6 -translate-1/2 items-center justify-center rounded-full"
              >
                <span className="size-2.5 rounded-full border-2 border-brand bg-panel group-hover:bg-brand" />
                <span className="absolute bottom-full z-10 hidden rounded-md bg-ink px-2.5 py-1.5 whitespace-nowrap text-white group-hover:block group-focus-visible:block">
                  Band {formatBand(attempt.band)} · {attempt.module}, {formatDate(attempt.date)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
      <div aria-hidden className="col-start-2 mt-2 flex justify-between">
        <span>{formatDate(attempts[0].date)}</span>
        {attempts.length > 1 && <span>{formatDate(attempts.at(-1)!.date)}</span>}
      </div>
    </div>
  );
}
