import { notFound } from "next/navigation";
import { Page, Panel } from "@/components/page";
import { ButtonLink } from "@/components/ui/button";
import { formatBand } from "@/lib/bands";
import { answerLabel, type GradedAnswer } from "@/lib/exam";
import { loadAttempt } from "@/lib/records";
import { TESTS, TEST_TABLES } from "@/lib/tests";
import { cn } from "@/lib/utils";

type Attempt = {
  test_title: string;
  score: number;
  total_questions: number;
  band_score: number;
  answers_json: Record<string, GradedAnswer>;
  explanations_json: Record<string, string>;
};

/** A marked reading or listening test: the band, then every question with the learner's answer and the key. */
export async function TestResult({ module, id }: { module: "reading" | "listening"; id: string }) {
  const attempt = await loadAttempt<Attempt>(TEST_TABLES[module], id);
  const test = TESTS[module].find((t) => t.title === attempt.test_title);
  if (!test) notFound();

  return (
    <Page
      title={`${attempt.score} of ${attempt.total_questions} correct.`}
      lead={test.title}
      actions={
        <ButtonLink href={`/${module}`} variant="secondary">
          Take another test
        </ButtonLink>
      }
    >
      <Panel title="Band">
        <p className="font-display text-[112px] tabular-nums">{formatBand(attempt.band_score)}</p>
        <p className="mt-4 text-[15px] text-soft">An estimate: your marks scaled to the real 40-question paper.</p>
      </Panel>

      <h2 className="mt-10 mb-2 text-[17px] font-semibold">Question by question</h2>
      <ol className="divide-y border-y">
        {test.questions.map((question) => {
          const { correct, correctAnswer, submittedAnswer } = attempt.answers_json[question.id];
          return (
            <li key={question.id} className="grid grid-cols-[20px_1fr] gap-x-3 gap-y-2 py-4 text-[15px]">
              <span className="font-medium tabular-nums">{question.id}</span>
              <p>{question.text}</p>
              <p className={cn("col-start-2", correct ? "text-good" : "text-bad")}>
                <span className="font-medium">{correct ? "Correct: " : "Your answer: "}</span>
                {submittedAnswer.trim() ? answerLabel(question, submittedAnswer) : "left blank"}
              </p>
              {!correct && (
                <p className="col-start-2">
                  <span className="font-medium">Correct answer: </span>
                  {answerLabel(question, correctAnswer)}
                </p>
              )}
              {!correct && attempt.explanations_json[question.id] && (
                <p className="col-start-2 text-soft">{attempt.explanations_json[question.id]}</p>
              )}
            </li>
          );
        })}
      </ol>
    </Page>
  );
}
