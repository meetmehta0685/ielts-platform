import type { Metadata } from "next";
import { Page, Section } from "@/components/page";
import { BandBanner, Criteria, NextSteps } from "@/components/results/band-report";
import { ButtonLink } from "@/components/ui/button";
import type { SpeakingSubmission } from "@/lib/marking";
import { loadAttempt, loadTarget } from "@/lib/records";
import { countWords, formatDate, plural } from "@/lib/utils";

export const metadata: Metadata = { title: "Speaking result" };

export default async function SpeakingResultPage({ params }: { params: Promise<{ id: string }> }) {
  const [answer, target] = await Promise.all([
    loadAttempt<SpeakingSubmission & { created_at: string }>("speaking_submissions", (await params).id),
    loadTarget(),
  ]);
  const { examiner_comments, improvements } = answer.feedback_json;
  const nextPart = answer.part && answer.part < 3 ? answer.part + 1 : null;

  return (
    <Page
      title={answer.part ? `Speaking Part ${answer.part}` : "Speaking interview"}
      lead={`${plural(countWords(answer.transcript), "word")} spoken, ${formatDate(answer.created_at, { day: "numeric", month: "long" })}`}
      actions={
        <>
          {!nextPart && (
            <ButtonLink href="/records" variant="secondary">
              All results
            </ButtonLink>
          )}
          <ButtonLink href={`/speaking?part=${answer.part ?? 1}`} variant={nextPart ? "secondary" : "primary"}>
            {answer.part ? "Try this part again" : "Practise speaking"}
          </ButtonLink>
          {nextPart && <ButtonLink href={`/speaking?part=${nextPart}`}>Go on to Part {nextPart}</ButtonLink>}
        </>
      }
      banner={<BandBanner band={answer.band_score} target={target} />}
    >
      <div className="flex flex-col gap-14">
        <div className="grid gap-x-14 gap-y-12 lg:grid-cols-2">
          <Criteria
            target={target}
            criteria={[
              ["Fluency and coherence", answer.fluency_coherence],
              ["Lexical resource", answer.lexical_resource],
              ["Grammatical range and accuracy", answer.grammatical_range],
              ["Pronunciation (a guess, from the transcript)", answer.pronunciation],
            ]}
          />
          <NextSteps steps={improvements} />
        </div>
        <Section title="The examiner’s comments">
          <p className="max-w-[68ch] text-[17px] leading-[1.65] wrap-anywhere whitespace-pre-wrap">{examiner_comments}</p>
        </Section>
        <section aria-labelledby="said">
          <h2 id="said" className="title text-[26px]">
            What you said
          </h2>
          <div className="mt-2">
            <p className="max-w-[68ch] text-[15px] leading-snug text-soft">{answer.prompt}</p>
            <p className="paper-text mt-5 max-w-[66ch] wrap-anywhere whitespace-pre-wrap">{answer.transcript}</p>
          </div>
        </section>
      </div>
    </Page>
  );
}
