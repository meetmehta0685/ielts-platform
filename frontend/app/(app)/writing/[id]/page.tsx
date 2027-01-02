import type { Metadata } from "next";
import { Page, Section } from "@/components/page";
import { BandBanner, Criteria, NextSteps } from "@/components/results/band-report";
import { MarkedScript } from "@/components/results/marked-script";
import { ButtonLink } from "@/components/ui/button";
import { realCorrections, type WritingSubmission } from "@/lib/marking";
import { loadAttempt, loadTarget } from "@/lib/records";
import { countWords, formatDate, plural } from "@/lib/utils";
import { PAPERS } from "@/lib/writing";

export const metadata: Metadata = { title: "Writing result" };

export default async function WritingResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [essay, target] = await Promise.all([
    loadAttempt<WritingSubmission & { created_at: string }>("writing_submissions", id),
    loadTarget(),
  ]);
  const { corrections, vocabulary_suggestions, improved_essay, improvements } = essay.feedback_json;
  const paper = PAPERS[essay.task_type];

  return (
    <Page
      title={`Writing ${paper.name}`}
      lead={`${plural(countWords(essay.essay), "word")}, ${formatDate(essay.created_at, { day: "numeric", month: "long" })}`}
      actions={
        <>
          <ButtonLink href="/records" variant="secondary">
            All results
          </ButtonLink>
          <ButtonLink href={`/writing?task=${essay.task_type}`}>Write another</ButtonLink>
        </>
      }
      banner={<BandBanner band={essay.band_score} target={target} />}
    >
      <div className="flex flex-col gap-16">
        <div className="grid gap-x-14 gap-y-12 lg:grid-cols-2">
          <Criteria
            target={target}
            criteria={[
              [essay.task_type === "task1" ? "Task achievement" : "Task response", essay.task_response],
              ["Coherence and cohesion", essay.coherence_cohesion],
              ["Lexical resource", essay.lexical_resource],
              ["Grammatical range and accuracy", essay.grammatical_range_accuracy],
            ]}
          />
          <NextSteps steps={improvements} />
        </div>

        <section aria-labelledby="script">
          <h2 id="script" className="title text-[26px]">
            Your answer, marked
          </h2>
          <details className="group mt-2 mb-5 text-[15px] print:hidden">
            <summary className="w-fit list-none py-1.5 [&::-webkit-details-marker]:hidden">
              <span className="link font-medium">
                <span className="group-open:hidden">Show the question</span>
                <span className="hidden group-open:inline">Hide the question</span>
              </span>
            </summary>
            <p className="paper-text mt-2 max-w-[66ch] wrap-anywhere whitespace-pre-wrap">{essay.prompt}</p>
          </details>
          <p className="mt-2 mb-5 hidden text-[15px] wrap-anywhere whitespace-pre-wrap text-soft print:block">{essay.prompt}</p>
          <MarkedScript id={id} essay={essay.essay} corrections={realCorrections(corrections)} />
        </section>

        {vocabulary_suggestions.length > 0 && (
          <Section title="Stronger words">
            <ul className="divide-y">
              {vocabulary_suggestions.map(({ original, suggestion, explanation }, i) => (
                <li key={i} className="grid gap-x-8 gap-y-1 py-3.5 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
                  <p className="paper-text leading-snug wrap-anywhere">
                    {original} <span aria-hidden>→</span> <span className="font-semibold">{suggestion}</span>
                  </p>
                  <p className="text-[15px] leading-relaxed text-soft">{explanation}</p>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {improved_essay && (
          <section aria-labelledby="improved">
            <h2 id="improved" className="title text-[26px]">
              The same ideas, near the top of the scale
            </h2>
            <p className="mt-2 mb-5 max-w-[60ch] text-[16px] text-soft">
              A rewrite that keeps what you argued. Borrow the structure, not the sentences.
            </p>
            <p className="paper-text max-w-[66ch] wrap-anywhere whitespace-pre-wrap">{improved_essay}</p>
          </section>
        )}
      </div>
    </Page>
  );
}
