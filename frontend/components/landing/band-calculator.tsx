"use client";

import { useState } from "react";
import { Band, BandSlider } from "@/components/band";
import { formatBand, mean, MODULES, overallBand } from "@/lib/bands";

/** Four bands in, one overall out, worked out again at every change. */
export function BandCalculator() {
  const [bands, setBands] = useState([7, 6.5, 5.5, 5.5]);
  const average = mean(bands);
  const overall = overallBand(bands);
  const rounding = overall === average ? "already a band" : `rounded ${overall > average ? "up" : "down"} to the nearest half`;

  return (
    <div className="grid gap-x-20 gap-y-10 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-center">
      <div className="border-y">
        {MODULES.map((module, i) => (
          <div
            key={module}
            data-paper={module}
            className="grid grid-cols-[1fr_auto] items-center gap-x-8 border-b py-3 last:border-0 sm:grid-cols-[90px_minmax(0,1fr)_40px]"
          >
            <span className="text-[17px] font-medium">{module}</span>
            <div className="max-sm:order-last max-sm:col-span-2">
              <BandSlider label={`${module} band`} value={bands[i]} onChange={(band) => setBands(bands.with(i, band))} className="h-7" />
            </div>
            <span aria-hidden className="text-right text-[20px] font-semibold">
              {formatBand(bands[i])}
            </span>
          </div>
        ))}
      </div>
      <output className="block">
        <span className="label block">Overall band</span>
        <Band key={overall} band={overall} className="mt-2 -ml-1 display text-[132px] sm:text-[160px]" />
        <span className="mt-3 block text-[16px] leading-normal text-soft">
          The average is {average}, {rounding}.
        </span>
      </output>
    </div>
  );
}
