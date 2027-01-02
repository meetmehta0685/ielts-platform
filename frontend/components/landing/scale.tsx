"use client";

import { useEffect, useState } from "react";
import { BandSlider, RulerNumbers } from "@/components/band";
import { formatBand } from "@/lib/bands";

const FROM = 4;
const GOAL = 7;

/** What each band says about someone's English, in short. */
const MEANS: Record<number, string> = {
  4: "You manage in familiar situations",
  5: "You get the overall meaning across",
  6: "You’re effective, with some slips",
  7: "You handle complex language well",
  8: "You’re fluent, with the odd slip",
  9: "You’re in full command of the language",
};

/** The half band, acted out: the scale settles short of 7.0, then closes the gap. After that it is the visitor's to drag. */
export function Scale() {
  const [band, setBand] = useState(GOAL - 0.5);
  useEffect(() => {
    const timer = setTimeout(() => setBand((now) => (now === GOAL - 0.5 ? GOAL : now)), 1500);
    return () => clearTimeout(timer);
  }, []);
  const whole = Math.floor(band);

  return (
    <div>
      {/* The figure rides along above the swell. */}
      <div aria-hidden>
        <div
          className="w-full transition-transform duration-260 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(${((band - FROM) / (9 - FROM)) * 100}%)` }}
        >
          {/* Centred on its tick, and kept inside the page at either end. */}
          <span
            className="title block w-fit text-[34px] transition-transform duration-260 ease-out sm:text-[52px]"
            style={{ transform: `translateX(${band === FROM ? 0 : band === 9 ? -100 : -50}%)` }}
          >
            {formatBand(band)}
          </span>
        </div>
      </div>
      <div className="mt-3">
        <BandSlider label="See what each band means" value={band} onChange={setBand} target={GOAL} from={FROM} className="h-16 sm:h-24" />
      </div>
      <div className="mt-1">
        <RulerNumbers from={FROM} current={band} />
      </div>
      <p className="mt-6 text-[16px] text-soft">
        <span className="font-medium text-ink">Band {formatBand(band)}.</span> {MEANS[whole]}
        {band !== whole && ", and the next band is in reach"}.
      </p>
    </div>
  );
}
