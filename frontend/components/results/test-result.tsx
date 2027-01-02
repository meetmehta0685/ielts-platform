import { notFound } from "next/navigation";
import { Mark } from "@/components/mark";
import { Page } from "@/components/page";
import { ButtonLink } from "@/components/ui/button";
import { formatBand } from "@/lib/bands";
import { answerLabel, type GradedAnswer } from "@/lib/exam";
import { loadAttempt, loadTarget } from "@/lib/records";
import { TESTS, TEST_TABLES } from "@/lib/tests";
import { formatDate } from "@/lib/utils";
import { BandBanner } from "./band-report";

type Attempt = {
  test_title: string;
  score: number;
  total_questions: number;
  band_score: number;
  created_at: string;
  answers_json: Record<string, GradedAnswer>;
  explanations_json: Record<string, string>;
};

/** A marked reading or listening test: the band, and every answer ticked or crossed with the reason. */
export async function TestResult({ module, id }: { module: "reading" | "listening"; id: string }) {
  const [attempt, target] = await Promise.all([loadAttempt<Attempt>(TEST_TABLES[module], id), loadTarget()]);
  const test = TESTS[module].find((t) => t.title === attempt.test_title);
  if (!test) notFound();
  const source = "passage" in test ? test.passage.text : test.transcript;

  return (
    <Page
      title={`${attempt.score} out of ${attempt.total_questions}`}
      lead={`${test.title}, ${formatDate(attempt.created_at, { day: "numeric", month: "long" })}`}
      actions={
        <>
          <ButtonLink href="/records" variant="secondary">
            All results
          </ButtonLink>
          <ButtonLink href={`/${module}`}>Sit another</ButtonLink>
        </>
      }
      banner={<BandBanner band={attempt.band_score} target={target} />}
    >
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
        <div className="lg:sticky lg:top-10">
          <h2 id="answers" className="title text-[26px]">
            Your answers, marked
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-soft">
            The band scales your mark up to the real 40-question paper, so one answer here moves it a long way.
            {attempt.band_score > 0 && attempt.band_score < 9 && ` Treat ${formatBand(attempt.band_score)} as a rough reading.`}
          </p>
        </div>
        <section aria-labelledby="answers">
          <ol className="border-t">
            {test.questions.map((question, i) => {
              const answer = attempt.answers_json?.[question.id];
              if (!answer) return null;
              const { correct, correctAnswer, submittedAnswer } = answer;
              const why = attempt.explanations_json?.[question.id];
              return (
                <li key={question.id} className="grid grid-cols-[28px_minmax(0,1fr)_20px] gap-x-2 border-b py-6 print:break-inside-avoid">
                  <span className="text-[17px] leading-[1.5] text-soft tabular-nums">{question.id}</span>
                  <p className="text-[17px] leading-[1.5] font-medium text-pretty">{question.text}</p>
                  <Mark correct={correct} delay={350 + i * 70} className="mt-[3px]" />
                  <dl className="col-start-2 mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-[16px]">
                    <dt className="text-soft">You put</dt>
                    <dd className="wrap-anywhere">
                      {submittedAnswer.trim() ? answerLabel(question, submittedAnswer) : "Nothing"}
                      <span className="sr-only">, {correct ? "correct" : "wrong"}</span>
                    </dd>
                    {!correct && (
                      <>
                        <dt className="text-soft">Answer</dt>
                        <dd className="font-medium text-accent">{answerLabel(question, correctAnswer)}</dd>
                      </>
                    )}
                  </dl>
                  {!correct && why && <p className="col-start-2 mt-2 max-w-[60ch] text-[15px] leading-relaxed text-soft">{why}</p>}
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <details className="group mt-12 border-y not-open:print:hidden">
        <summary className="flex min-h-14 list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
          {module === "reading" ? "Read the passage again" : "Read what was said"}
          <span aria-hidden className="text-[22px] leading-none font-normal transition-transform group-open:rotate-45">
            +
          </span>
        </summary>
        <div className="pb-8">
          <p className="paper-text max-w-[66ch] whitespace-pre-wrap">{source}</p>
          {"audioUrl" in test && <audio controls src={test.audioUrl} preload="none" className="mt-5 w-full max-w-[66ch]" />}
        </div>
      </details>
    </Page>
  );
}
