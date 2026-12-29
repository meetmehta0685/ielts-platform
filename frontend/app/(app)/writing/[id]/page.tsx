import type { Metadata } from "next";
import { Page, Panel } from "@/components/page";
import { BandReport, NextSteps } from "@/components/results/band-report";
import { ButtonLink } from "@/components/ui/button";
import { applyCorrections, type WritingSubmission } from "@/lib/marking";
import { loadAttempt } from "@/lib/records";
import { countWords, plural } from "@/lib/utils";
import { PAPERS } from "@/lib/writing";

export const metadata: Metadata = { title: "Writing result" };

export default async function WritingResultPage({ params }: { params: Promise<{ id: string }> }) {
  const essay = await loadAttempt<WritingSubmission>("writing_submissions", (await params).id);
  const { corrections, vocabulary_suggestions, improved_essay, improvements } = essay.feedback_json;

  return (
    <Page
      title={`Your ${PAPERS[essay.task_type].name} answer, marked.`}
      lead={`${plural(countWords(essay.essay), "word")}, ${plural(corrections.length, "correction")}.`}
      actions={
        <ButtonLink href="/writing" variant="secondary">
          Write another
        </ButtonLink>
      }
    >
      <div className="flex flex-col gap-4">
        <BandReport
          overall={essay.band_score}
          criteria={[
            [essay.task_type === "task1" ? "Task achievement" : "Task response", essay.task_response],
            ["Coherence and cohesion", essay.coherence_cohesion],
            ["Lexical resource", essay.lexical_resource],
            ["Grammatical range and accuracy", essay.grammatical_range_accuracy],
          ]}
        />
        <NextSteps steps={improvements} />

        <section className="rounded-2xl p-5 shadow-tile sm:p-8">
          <h2 className="text-[15px] font-semibold">Your answer</h2>
          <details className="mt-2 text-[15px] text-soft">
            <summary>The question</summary>
            <p className="mt-2 max-w-[70ch] whitespace-pre-wrap">{essay.prompt}</p>
          </details>
          <div className="mt-5 max-w-[70ch] text-[17px] leading-[1.75] whitespace-pre-wrap">
            {applyCorrections(essay.essay, corrections).map((piece, i) =>
              typeof piece === "string" ? (
                piece
              ) : (
                <span key={i} title={piece.explanation}>
                  <del className="text-soft decoration-bad">{piece.original}</del>{" "}
                  <ins className="rounded bg-brand-tint px-0.5 no-underline">{piece.correction}</ins>
                </span>
              )
            )}
          </div>
        </section>

        {corrections.length > 0 && (
          <Panel title="Corrections">
            <Changes changes={corrections.map((c) => ({ from: c.original, to: c.correction, why: c.explanation }))} />
          </Panel>
        )}
        {vocabulary_suggestions.length > 0 && (
          <Panel title="Stronger words">
            <Changes
              changes={vocabulary_suggestions.map((v) => ({ from: v.original, to: v.suggestion, why: v.explanation }))}
            />
          </Panel>
        )}
        <Panel title="An improved version">
          <p className="max-w-[70ch] text-[17px] leading-[1.75] whitespace-pre-wrap">{improved_essay}</p>
        </Panel>
      </div>
    </Page>
  );
}

function Changes({ changes }: { changes: { from: string; to: string; why: string }[] }) {
  return (
    <ul className="divide-y text-[15px]">
      {changes.map(({ from, to, why }, i) => (
        <li key={i} className="grid gap-x-6 gap-y-1 py-3 first:pt-0 last:pb-0 md:grid-cols-2">
          <del className="text-soft decoration-bad">{from}</del>
          <ins className="font-medium no-underline">{to}</ins>
          <p className="text-sm text-soft md:col-span-2">{why}</p>
        </li>
      ))}
    </ul>
  );
}
