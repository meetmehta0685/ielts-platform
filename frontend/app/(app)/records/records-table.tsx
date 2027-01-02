"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { IconArrowDown, IconArrowUp } from "@tabler/icons-react";
import { ButtonLink } from "@/components/ui/button";
import { Booklet } from "@/components/paper";
import { Choice } from "@/components/ui/choice";
import { formatBand, MODULES, type Module } from "@/lib/bands";
import type { AttemptRecord } from "@/lib/records";
import { cn, formatDate } from "@/lib/utils";

const FILTERS = ["All", ...MODULES] as const;
type Filter = (typeof FILTERS)[number];

/** `-` sorts from high to low. Newest first is the order the records arrive in. */
const SORTS: Record<string, (a: AttemptRecord, b: AttemptRecord) => number> = {
  "-date": () => 0,
  date: (a, b) => a.date.localeCompare(b.date),
  "-band": (a, b) => b.band - a.band,
  band: (a, b) => a.band - b.band,
};

/** Every attempt, filtered and sorted in the address, so Back and a saved link bring the same view. */
export function RecordsTable({ records }: { records: AttemptRecord[] }) {
  const params = useSearchParams();
  const filter: Filter = FILTERS.find((f) => f === params.get("paper")) ?? "All";
  const sort = params.get("sort") ?? "-date";
  const shown = records.filter((r) => filter === "All" || r.module === filter).toSorted(SORTS[sort] ?? SORTS["-date"]);

  const set = (key: string, value: string, fallback: string) => {
    const next = new URLSearchParams(params);
    if (value === fallback) next.delete(key);
    else next.set(key, value);
    window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
  };

  const sortHeader = (column: "date" | "band", label: string, right = false) => {
    const active = sort.replace("-", "") === column;
    const ascending = active && !sort.startsWith("-");
    const Arrow = ascending ? IconArrowUp : IconArrowDown;
    return (
      <th scope="col" aria-sort={active ? (ascending ? "ascending" : "descending") : "none"} className="p-0">
        <button
          type="button"
          onClick={() => set("sort", active && !ascending ? column : `-${column}`, "-date")}
          className={cn("label flex h-11 w-full items-center gap-1 rounded-cell hover:text-ink", right && "flex-row-reverse")}
        >
          {label}
          <Arrow aria-hidden className={cn("size-3.5", !active && "opacity-0")} />
        </button>
      </th>
    );
  };

  return (
    <>
      <Choice
        label="Show"
        value={filter}
        onChange={(next) => set("paper", next, "All")}
        options={FILTERS.map((value) => ({ value, label: value }))}
      />
      <div className="mt-6">
        {shown.length > 0 ? (
          <table className="w-full text-left text-[16px]">
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="label h-11">
                  Paper
                </th>
                <th scope="col" className="label pr-8 max-sm:hidden">
                  Module
                </th>
                {sortHeader("date", "Date")}
                <th scope="col" className="label pr-8 text-right max-sm:hidden">
                  Marks
                </th>
                {sortHeader("band", "Band", true)}
              </tr>
            </thead>
            <tbody>
              {shown.map((record) => (
                <tr key={record.href} className="relative border-b transition-colors last:border-0 hover:bg-wash/70">
                  <td className="w-full py-3.5 pr-4">
                    <Link href={record.href} className="leading-snug font-medium wrap-anywhere after:absolute after:inset-0">
                      {record.title}
                    </Link>
                    {!record.title.includes(record.module) && (
                      <span className="block text-[14px] text-soft sm:hidden">{record.module}</span>
                    )}
                  </td>
                  <td className="pr-8 text-soft max-sm:hidden">
                    <span className="flex items-center gap-2.5">
                      <Booklet paper={record.module} />
                      {record.module}
                    </span>
                  </td>
                  <td className="pr-5 whitespace-nowrap text-soft sm:pr-8">{formatDate(record.date)}</td>
                  <td className="pr-8 text-right whitespace-nowrap text-soft max-sm:hidden">
                    {record.rawScore?.replace("/", " of ") ?? "—"}
                  </td>
                  <td className="text-right text-[18px] font-semibold">{formatBand(record.band)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t py-6">
            <p className="text-[16px]">No {filter} papers marked yet.</p>
            <ButtonLink href={`/${(filter as Module).toLowerCase()}`} variant="secondary" size="sm">
              Practise {filter}
            </ButtonLink>
          </div>
        )}
      </div>
    </>
  );
}
