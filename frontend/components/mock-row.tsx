import Link from "next/link";
import { formatBand, MODULES } from "@/lib/bands";
import type { Mock } from "@/lib/mocks";
import { formatDate } from "@/lib/utils";

/** A finished mock on one line: its four bands, each on its paper's colour, and the overall. Opens the report. */
export function MockRow({ mock, title }: { mock: Mock; title: string }) {
  return (
    <div className="group relative flex items-center gap-4 py-4 sm:gap-7">
      <p className="min-w-0 flex-1 leading-snug">
        <Link
          href={mock.href}
          className="text-[16px] font-medium underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-ink after:absolute after:inset-0"
        >
          {title}
        </Link>
        <span className="block text-[14px] text-soft">{formatDate(mock.date)}</span>
      </p>
      <ul className="flex shrink-0 overflow-hidden rounded-[4px]">
        {MODULES.map((module, i) => (
          <li
            key={module}
            data-paper={module}
            className="on-stock grid h-9 w-9 place-items-center text-[14px] font-medium tabular-nums sm:w-12 sm:text-[15px]"
          >
            <span className="sr-only">{module} </span>
            {formatBand(mock.bands[i])}
          </li>
        ))}
      </ul>
      <p className="shrink-0 text-right text-[20px] font-semibold">
        <span className="sr-only">Overall </span>
        {formatBand(mock.overall)}
      </p>
    </div>
  );
}
