"use client";

import Link from "next/link";
import { useState } from "react";
import { ModuleName } from "@/components/page";
import { Select } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { formatBand, MODULES, type Module } from "@/lib/bands";
import type { AttemptRecord } from "@/lib/records";
import { formatDate } from "@/lib/utils";

const FILTERS = ["All", ...MODULES] as const;

const SORTS = {
  "Newest first": () => 0, // The order the records arrive in.
  "Highest band": (a: AttemptRecord, b: AttemptRecord) => b.band - a.band,
  "Lowest band": (a: AttemptRecord, b: AttemptRecord) => a.band - b.band,
};

export function RecordsTable({ records }: { records: AttemptRecord[] }) {
  const [filter, setFilter] = useState<Module | "All">("All");
  const [sort, setSort] = useState<keyof typeof SORTS>("Newest first");
  const shown = records.filter((r) => filter === "All" || r.module === filter).toSorted(SORTS[sort]);

  return (
    <>
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row">
        <SegmentedControl
          label="Filter by module"
          value={filter}
          onChange={setFilter}
          options={FILTERS.map((value) => ({ value, label: value }))}
        />
        <Select
          aria-label="Sort"
          value={sort}
          onChange={(event) => setSort(event.target.value as keyof typeof SORTS)}
          className="w-auto"
        >
          {Object.keys(SORTS).map((label) => (
            <option key={label}>{label}</option>
          ))}
        </Select>
      </div>

      <table className="mt-6 w-full text-left text-[15px] [&_td]:py-3 [&_td]:pr-4 [&_td:last-child]:pr-0 [&_th]:py-2 [&_th]:pr-4 [&_th]:text-sm [&_th]:font-normal [&_th]:text-soft [&_th:last-child]:pr-0">
        <thead>
          <tr className="border-b">
            <th scope="col">Task</th>
            <th scope="col" className="hidden sm:table-cell">
              Module
            </th>
            <th scope="col">Date</th>
            <th scope="col" className="hidden text-right sm:table-cell">
              Raw score
            </th>
            <th scope="col" className="text-right">
              Band
            </th>
          </tr>
        </thead>
        <tbody>
          {shown.map((record) => (
            <tr key={record.href} className="border-b transition-colors hover:bg-panel">
              <td>
                <Link href={record.href} className="hover:underline">
                  {record.title}
                </Link>
              </td>
              <td className="hidden text-soft sm:table-cell">
                <ModuleName module={record.module} />
              </td>
              <td className="whitespace-nowrap text-soft">{formatDate(record.date)}</td>
              <td className="hidden text-right text-soft tabular-nums sm:table-cell">{record.rawScore}</td>
              <td className="text-right text-[17px] tabular-nums">{formatBand(record.band)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown.length === 0 && <p className="mt-6 text-[15px] text-soft">No {filter} results yet.</p>}
    </>
  );
}
