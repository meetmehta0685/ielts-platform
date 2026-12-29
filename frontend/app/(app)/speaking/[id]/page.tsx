import type { Metadata } from "next";
import { Page, Panel } from "@/components/page";
import { BandReport, NextSteps } from "@/components/results/band-report";
import { ButtonLink } from "@/components/ui/button";
import type { SpeakingSubmission } from "@/lib/marking";
import { loadAttempt } from "@/lib/records";
import { countWords, plural } from "@/lib/utils";

export const metadata: Metadata = { title: "Speaking result" };

export default async function SpeakingResultPage({ params }: { params: Promise<{ id: string }> }) {
  const answer = await loadAttempt<SpeakingSubmission>("speaking_submissions", (await params).id);
  const { examiner_comments, improvements } = answer.feedback_json;
  const nextPart = answer.part && answer.part < 3 ? answer.part + 1 : null;

  return (
    <Page
      title={answer.part ? `Part ${answer.part}, marked.` : "Your speaking interview, marked."}
      lead={`${plural(countWords(answer.transcript), "word")} spoken. Pronunciation is estimated from the transcript.`}
      actions={
        <>
          <ButtonLink href={`/speaking?part=${answer.part ?? 1}`} variant="secondary">
            {answer.part ? "Try this part again" : "Practise speaking"}
          </ButtonLink>
          {nextPart && (
            <ButtonLink href={`/speaking?part=${nextPart}`} variant="accent">
              Go on to Part {nextPart}
            </ButtonLink>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <BandReport
          overall={answer.band_score}
          criteria={[
            ["Fluency and coherence", answer.fluency_coherence],
            ["Lexical resource", answer.lexical_resource],
            ["Grammatical range and accuracy", answer.grammatical_range],
            ["Pronunciation", answer.pronunciation],
          ]}
        />
        <Panel title="Examiner's comments">
          <p className="max-w-[70ch] text-[17px] leading-[1.7] whitespace-pre-wrap">{examiner_comments}</p>
        </Panel>
        <NextSteps steps={improvements} />
        <section className="rounded-2xl p-5 shadow-tile sm:p-8">
          <h2 className="text-[15px] font-semibold">What you said</h2>
          <p className="mt-1 mb-5 text-sm text-soft">{answer.prompt}</p>
          <p className="max-w-[70ch] text-[17px] leading-[1.75]">{answer.transcript}</p>
        </section>
      </div>
    </Page>
  );
}
