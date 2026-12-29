import { Panel, ProgressBar } from "@/components/page";
import { formatBand } from "@/lib/bands";

/** The overall band beside the four criteria it averages. */
export function BandReport({ overall, criteria }: { overall: number; criteria: [name: string, band: number][] }) {
  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Panel title="Overall band" className="lg:col-span-4">
        <p className="font-display text-[112px] tabular-nums">{formatBand(overall)}</p>
      </Panel>
      <Panel title="Band by criterion" className="lg:col-span-8">
        <dl className="divide-y">
          {criteria.map(([name, band]) => (
            <div key={name} className="grid grid-cols-[1fr_auto] items-center gap-6 py-3 sm:grid-cols-[1fr_1fr_auto]">
              <dt className="text-[15px]">{name}</dt>
              <ProgressBar value={band / 9} className="hidden sm:block" />
              <dd className="text-[22px] tabular-nums">{formatBand(band)}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </div>
  );
}

export function NextSteps({ steps }: { steps: string[] }) {
  return (
    <Panel title="What to change next">
      <ul className="flex list-disc flex-col gap-2.5 pl-5 text-[15px] leading-relaxed marker:text-soft">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ul>
    </Panel>
  );
}
