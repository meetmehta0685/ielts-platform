import { Band, Ruler, RulerNumbers } from "@/components/band";
import { Section } from "@/components/page";
import { formatBand, gapInWords } from "@/lib/bands";

/** A result's band and where it falls on the scale, for the head of its page. */
export function BandBanner({ band, target, delay }: { band: number; target: number | null; delay?: number }) {
  const from = Math.max(0, Math.min(4, Math.floor(band)));
  return (
    <section aria-label="Overall band" className="grid items-end gap-x-12 gap-y-6 sm:grid-cols-[auto_minmax(0,1fr)]">
      <Band band={band} delay={delay} className="display -ml-1.5 text-[128px] leading-[0.8] sm:text-[168px]" />
      <div>
        {target !== null && <p className="mb-5 text-[19px] font-medium">{distance(band, target)}</p>}
        <Ruler band={band} target={target ?? undefined} from={from} arrival="inked" className="h-12" />
        <div className="mt-2">
          <RulerNumbers from={from} />
        </div>
      </div>
    </section>
  );
}

/** The four criteria the overall band averages. */
export function Criteria({ criteria, target }: { criteria: [name: string, band: number][]; target: number | null }) {
  const from = Math.max(0, Math.min(4, ...criteria.map(([, band]) => Math.floor(band))));
  return (
    <Section title="Band by criterion">
      <dl>
        {criteria.map(([name, band]) => (
          <div
            key={name}
            className="grid grid-cols-[minmax(0,1fr)_36px] items-center gap-x-6 border-b py-3 first:pt-0 last:border-0 sm:grid-cols-[150px_minmax(0,1fr)_36px]"
          >
            <dt className="text-[16px] leading-snug">{name}</dt>
            <dd className="contents">
              <Ruler band={band} target={target ?? undefined} from={from} className="h-5 max-sm:order-last max-sm:col-span-2 max-sm:mt-3" />
              <span className="text-right text-[18px] font-semibold">{formatBand(band)}</span>
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

/** How a band compares with the target, in words. */
function distance(band: number, target: number): string {
  if (band >= target)
    return band === target ? `Right on your target of ${formatBand(target)}.` : `Past your target of ${formatBand(target)}.`;
  if (band === 0) return `You’re aiming for ${formatBand(target)}.`;
  const gap = target - band;
  return `${gapInWords(gap)} short of your ${formatBand(target)}.`;
}

export function NextSteps({ steps }: { steps: string[] }) {
  if (steps.length === 0) return null;
  return (
    <Section title="What to change next time">
      <ol className="flex flex-col gap-3">
        {steps.map((step, i) => (
          <li key={i} className="grid max-w-[72ch] grid-cols-[24px_1fr] text-[16px] leading-relaxed">
            <span className="text-soft tabular-nums">{i + 1}</span>
            {step}
          </li>
        ))}
      </ol>
    </Section>
  );
}
