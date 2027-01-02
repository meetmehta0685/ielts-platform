"use client";

import Link from "next/link";
import { Band } from "@/components/band";
import { Page } from "@/components/page";
import { BandBanner } from "@/components/results/band-report";
import { Button, ButtonLink } from "@/components/ui/button";
import { MODULES, overallBand } from "@/lib/bands";
import { BRAND } from "@/lib/brand";
import type { Marked } from "@/lib/client";
import { formatDate } from "@/lib/utils";

export type ReportedPaper = Marked & { created_at: string };

/** The mock's result, laid out to print on one page. Each band is on its own paper's colour. */
export function MockReport({
  name,
  target,
  results,
  sat = new Date().toISOString(),
}: {
  name: string;
  target: number | null;
  results: (Marked | null)[];
  /** When the last paper was marked. */
  sat?: string;
}) {
  const bands = results.flatMap((result) => result?.band_score ?? []);
  const overall = bands.length === MODULES.length ? overallBand(bands) : null;
  const lowest = Math.min(...bands);
  const raised = overallBand(bands.map((band) => (band === lowest ? band + 0.5 : band)));
  const weakest = MODULES.filter((_, i) => results[i]?.band_score === lowest);

  return (
    <Page
      title="Your mock report"
      lead={
        overall === null
          ? `An overall band needs all four papers, and ${bands.length ? "not every paper" : "none"} was marked this time.`
          : weakest.length === MODULES.length
            ? "Dead level across all four papers."
            : `${new Intl.ListFormat("en-GB").format(weakest)} came out lowest. ${raised > overall ? "Half a band there would lift your overall." : "That is where there is most to gain."}`
      }
      actions={
        <>
          <Button variant="secondary" onClick={() => window.print()}>
            Print or save
          </Button>
          <ButtonLink href="/dashboard">Done</ButtonLink>
        </>
      }
    >
      <article>
        {overall !== null && (
          <div className="mb-12">
            <BandBanner band={overall} target={target} />
          </div>
        )}
        <dl className="grid grid-cols-2 overflow-hidden rounded-[4px] sm:grid-cols-4 print:grid-cols-4">
          {MODULES.map((module, i) => {
            const result = results[i];
            return (
              <div
                key={module}
                data-paper={module}
                className="on-stock flex flex-col p-5 [print-color-adjust:exact] sm:min-h-[220px] sm:p-6"
              >
                <dt className="text-[19px] font-medium tracking-[-0.02em]">{module}</dt>
                <dd className="mt-auto pt-8">
                  {result ? (
                    <>
                      <Band band={result.band_score} delay={260 + i * 110} className="display text-[64px] sm:text-[80px]" />
                      <Link
                        href={`/${module.toLowerCase()}/${result.id}`}
                        aria-label={`See the ${module} marking`}
                        className="link mt-4 block w-fit text-[15px] print:hidden"
                      >
                        See the marking
                      </Link>
                    </>
                  ) : (
                    <span className="text-[16px]">Not marked</span>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
        <p className="mt-10 text-[15px] leading-relaxed text-soft">
          Sat by {name} on {formatDate(sat, { day: "numeric", month: "long", year: "numeric" })}. A practice estimate from {BRAND}, not an
          official IELTS result.
        </p>
      </article>
    </Page>
  );
}
