import { Fragment } from "react";
import { Dot } from "@/components/dot";
import { Input } from "@/components/ui/input";
import { choices, type Answers, type Question } from "@/lib/exam";
import { cn } from "@/lib/utils";

const INSTRUCTIONS: Record<Question["type"], string> = {
  "true-false-not-given":
    "Do these statements agree with the information given? Choose True if they do, False if they contradict it, or Not given if there is no information on this.",
  "multiple-choice": "Choose the correct answer.",
  "fill-gap": "Complete the sentence. Write no more than two words and/or a number, and write numbers as figures.",
};

export const questionId = (id: number) => `question-${id}`;

/** The question list, with the exam's instruction wherever the question type changes. */
export function Questions({
  questions,
  answers,
  onAnswer,
}: {
  questions: Question[];
  answers: Answers;
  onAnswer: (id: number, value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-8 pb-10">
      {questions.map((question, i) => (
        <Fragment key={question.id}>
          {question.type !== questions[i - 1]?.type && (
            <p className="text-[15px] leading-normal text-soft not-first:mt-2 not-first:border-t not-first:pt-7">
              {INSTRUCTIONS[question.type]}
            </p>
          )}
          <QuestionField question={question} value={answers[question.id] ?? ""} onChange={(value) => onAnswer(question.id, value)} />
        </Fragment>
      ))}
    </div>
  );
}

function QuestionField({ question, value, onChange }: { question: Question; value: string; onChange: (value: string) => void }) {
  const id = questionId(question.id);
  const isList = question.type === "multiple-choice";
  return (
    <fieldset id={id} aria-labelledby={`${id}-text`} className="grid min-w-0 scroll-mt-6 grid-cols-[28px_minmax(0,1fr)]">
      <span className="text-[17px] leading-[1.5] text-soft tabular-nums">{question.id}</span>
      <p id={`${id}-text`} className="paper-text text-(length:--exam-size) leading-[1.5] font-medium">
        {question.text}
      </p>
      <div className={cn("col-start-2 mt-3", !isList && question.type !== "fill-gap" && "-ml-2.5 flex flex-wrap", isList && "-ml-2.5")}>
        {question.type === "fill-gap" ? (
          <Input
            aria-labelledby={`${id}-text`}
            placeholder="Write your answer…"
            value={value}
            maxLength={200}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            onChange={(event) => onChange(event.target.value)}
            className="max-w-[340px] text-(length:--exam-size)"
          />
        ) : (
          choices(question).map((choice) => (
            <label
              key={choice.value}
              className={cn(
                "relative flex min-h-11 gap-3 rounded-cell py-2 pr-3.5 pl-2.5 leading-snug transition-colors hover:bg-wash",
                isList ? "paper-text items-start text-(length:--exam-size)" : "items-center text-[16px]",
              )}
            >
              <input
                type="radio"
                name={id}
                checked={value === choice.value}
                onChange={() => onChange(choice.value)}
                className="dot-input"
              />
              <Dot>{isList ? choice.value : undefined}</Dot>
              {/* A long option starts level with its letter. */}
              <span className={cn(isList && "pt-[calc((28px-1lh)/2)]")}>{choice.label}</span>
            </label>
          ))
        )}
      </div>
    </fieldset>
  );
}

/** Every question number in one strip, inked once answered. Each one goes to its question. */
export function QuestionStrip({ questions, answers, onGo }: { questions: Question[]; answers: Answers; onGo: (id: number) => void }) {
  const done = questions.filter((q) => answers[q.id]?.trim()).length;
  return (
    <nav aria-label="Questions" className="flex h-14 items-center gap-3 px-3 max-[359px]:px-2 sm:px-5">
      <div className="flex min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]">
        {questions.map(({ id }) => {
          const answered = Boolean(answers[id]?.trim());
          return (
            <button
              key={id}
              type="button"
              onClick={() => onGo(id)}
              aria-label={`Question ${id}, ${answered ? "answered" : "blank"}`}
              className="group grid h-12 min-w-11 place-items-center rounded-full -outline-offset-4"
            >
              <span
                data-answered={answered || undefined}
                className="grid size-8 place-items-center rounded-full bg-wash text-[14px] font-medium text-soft tabular-nums transition-[background-color,color,scale] duration-200 group-hover:bg-wash-strong group-active:scale-90 data-answered:bg-tone data-answered:text-white"
              >
                {id}
              </span>
            </button>
          );
        })}
      </div>
      <p className="shrink-0 text-[14px] text-soft tabular-nums">
        {done === questions.length ? (
          "All answered"
        ) : (
          <>
            {done} of {questions.length}
            <span className="max-[359px]:sr-only"> answered</span>
          </>
        )}
      </p>
    </nav>
  );
}
