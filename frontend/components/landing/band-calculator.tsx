"use client";

import { useState } from "react";
import { ModuleName } from "@/components/page";
import { Select } from "@/components/ui/input";
import { formatBand, mean, MODULES, overallBand } from "@/lib/bands";

const BANDS = Array.from({ length: 19 }, (_, i) => 9 - i / 2);

export function BandCalculator() {
  const [bands, setBands] = useState([7.5, 6.5, 6, 6.5]);
  const average = mean(bands);
  const overall = overallBand(bands);
  const rounding = overall === average ? "That is already a band" : `Rounded ${overall > average ? "up" : "down"}`;

  return (
    <div className="rounded-2xl p-5 shadow-tile sm:p-7 lg:col-span-7">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {MODULES.map((module, i) => (
          <label key={module} className="flex flex-col gap-2 text-sm">
            <ModuleName module={module} />
            <Select
              value={bands[i]}
              onChange={(event) => setBands(bands.with(i, Number(event.target.value)))}
              className="h-14 font-display text-2xl tabular-nums"
            >
              {BANDS.map((band) => (
                <option key={band} value={band}>
                  {formatBand(band)}
                </option>
              ))}
            </Select>
          </label>
        ))}
      </div>
      <output className="mt-4 flex items-center justify-between gap-4 rounded-lg bg-brand p-5 text-white">
        <span>
          <span className="block font-medium">Overall band</span>
          <span className="mt-1 block text-sm text-white/90 tabular-nums">
            Average {average}. {rounding}.
          </span>
        </span>
        <span className="font-display text-[44px] tabular-nums">{formatBand(overall)}</span>
      </output>
    </div>
  );
}
