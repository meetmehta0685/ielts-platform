import Link from "next/link";
import { Page } from "@/components/page";
import { Button, ButtonLink } from "@/components/ui/button";
import { formatBand, MODULES, overallBand } from "@/lib/bands";
import type { Marked } from "@/lib/client";
import { formatDate } from "@/lib/utils";

/** The mock's result, laid out to print on one page. */
export function MockReport({ name, results }: { name: string; results: (Marked | null)[] }) {
  const bands = results.flatMap((result) => result?.band_score ?? []);
  const overall = bands.length === MODULES.length ? overallBand(bands) : null;
  const weakest = MODULES[results.findIndex((result) => result?.band_score === Math.min(...bands))];

  return (
    <Page
      title="Your mock test report."
      lead={
        overall === null
          ? "An overall band needs all four papers, and not every paper was marked in this sitting."
          : `Your lowest band was in ${weakest}. Start your next week of practice there.`
      }
      actions={
        <>
          <ButtonLink href="/dashboard" variant="secondary">
            Back to home
          </ButtonLink>
          <Button variant="accent" onClick={() => window.print()}>
            Print or save as PDF
          </Button>
        </>
      }
    >
      <section className="rounded-2xl p-5 shadow-tile sm:p-6">
        <p className="mb-5 flex justify-between gap-4 text-[15px]">
          <span className="font-medium">{name}</span>
          {formatDate(new Date().toISOString(), { day: "numeric", month: "long", year: "numeric" })}
        </p>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-border ring-1 ring-border md:grid-cols-[repeat(4,1fr)_1.5fr]">
          {MODULES.map((module, i) => {
            const result = results[i];
            return (
              <div key={module} className="bg-sheet p-4">
                <dt className="text-[13px] text-soft">{module}</dt>
                <dd className="mt-2">
                  {result ? (
                    <>
                      <span className="font-display text-[40px] tabular-nums">{formatBand(result.band_score)}</span>
                      <Link href={`/${module.toLowerCase()}/${result.id}`} className="link mt-2 block text-sm print:hidden">
                        See the marking
                      </Link>
                    </>
                  ) : (
                    <span className="text-[15px] text-soft">Not marked</span>
                  )}
                </dd>
              </div>
            );
          })}
          <div className="col-span-2 bg-panel p-4 md:col-span-1">
            <dt className="text-[13px] text-soft">Overall band</dt>
            <dd className="mt-2">
              {overall === null ? (
                <span className="text-[15px] text-soft">Needs all four papers</span>
              ) : (
                <span className="font-display text-[88px] tabular-nums">{formatBand(overall)}</span>
              )}
            </dd>
          </div>
        </dl>
        <p className="mt-5 text-sm text-soft">A practice estimate, not an official IELTS result.</p>
      </section>
    </Page>
  );
}
