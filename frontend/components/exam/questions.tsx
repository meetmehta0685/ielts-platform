import { Fragment } from "react";
import { Input } from "@/components/ui/input";
import { choices, type Answers, type Question } from "@/lib/exam";
import { cn } from "@/lib/utils";

const INSTRUCTIONS: Record<Question["type"], string> = {
  "true-false-not-given":
    "Do these statements agree with the information given? Choose True if they do, False if they contradict it, or Not given if there is no information on this.",
  "multiple-choice": "Choose the correct answer.",
  "fill-gap": "Complete the sentence. Write no more than two words and/or a number, and write numbers as figures.",
};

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
    <div className="flex flex-col gap-7">
      {questions.map((question, i) => (
        <Fragment key={question.id}>
          {question.type !== questions[i - 1]?.type && (
            <p className="text-[0.88em] text-soft not-first:mt-3">{INSTRUCTIONS[question.type]}</p>
          )}
          <QuestionField
            question={question}
            value={answers[question.id] ?? ""}
            onChange={(value) => onAnswer(question.id, value)}
          />
        </Fragment>
      ))}
    </div>
  );
}

function QuestionField({
  question,
  value,
  onChange,
}: {
  question: Question;
  value: string;
  onChange: (value: string) => void;
}) {
  const labelId = `question-${question.id}`;
  return (
    <fieldset aria-labelledby={labelId}>
      <p id={labelId} className="flex gap-3">
        <span className="font-semibold tabular-nums">{question.id}</span>
        {question.text}
      </p>
      <div className={cn("mt-3 grid gap-2 pl-6", question.type === "true-false-not-given" && "grid-cols-3")}>
        {question.type === "fill-gap" ? (
          <Input
            aria-labelledby={labelId}
            placeholder="Your answer"
            value={value}
            maxLength={200}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => onChange(event.target.value)}
            className="h-11 text-[1em]"
          />
        ) : (
          choices(question).map((choice) => (
            <label
              key={choice.value}
              className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md bg-sheet px-3 py-2 text-[0.9em] leading-snug ring-1 ring-input transition-colors hover:bg-panel-strong has-checked:bg-brand-tint has-checked:ring-2 has-checked:ring-brand"
            >
              <input
                type="radio"
                name={labelId}
                checked={value === choice.value}
                onChange={() => onChange(choice.value)}
                className="size-4 shrink-0 accent-brand"
              />
              {choice.label}
            </label>
          ))
        )}
      </div>
    </fieldset>
  );
}
