export type Question = {
  id: number;
  type: "multiple-choice" | "true-false-not-given" | "fill-gap";
  text: string;
  options?: string[];
};

/** A question with its answer key, which stays on the server until the paper is marked. */
export type KeyedQuestion = Question & { answer: string };

type Paper = { id: string; title: string; minutes: number; questions: Question[] };
export type ReadingTest = Paper & { passage: { title: string; text: string } };
export type ListeningTest = Paper & {
  audioUrl: string;
  instructions: string;
  /** The recording's loudness from start to end, 0 to 1, drawn as its waveform. */
  peaks: number[];
};

/** Question id to the learner's answer: a letter, TRUE / FALSE / NOT GIVEN, or typed words. */
export type Answers = Record<number, string>;

export type GradedAnswer = { correct: boolean; correctAnswer: string; submittedAnswer: string };

export const isAnswered = (answers: Answers, id: number) => Boolean(answers[id]?.trim());

const normalise = (answer: string) => answer.trim().replace(/\s+/g, " ").toLowerCase();

export function grade(questions: KeyedQuestion[], answers: Answers) {
  const details: Record<number, GradedAnswer> = {};
  for (const { id, answer } of questions) {
    const submitted = answers[id] ?? "";
    details[id] = {
      correct: normalise(submitted) === normalise(answer),
      correctAnswer: answer,
      submittedAnswer: submitted,
    };
  }
  const score = Object.values(details).filter((d) => d.correct).length;
  return { score, details };
}

const TRUE_FALSE_LABELS: Record<string, string> = { TRUE: "True", FALSE: "False", "NOT GIVEN": "Not given" };

/** The choices a question offers, as the stored value and its label. Empty for typed answers. */
export function choices(question: Question): { value: string; label: string }[] {
  if (question.type === "true-false-not-given") {
    return Object.entries(TRUE_FALSE_LABELS).map(([value, label]) => ({ value, label }));
  }
  return (question.options ?? []).map((label, i) => ({ value: "ABCDEFG"[i], label }));
}

/** How a stored answer reads back to the learner: "B" becomes "B. The option text". */
export function answerLabel(question: Question, value: string): string {
  const label = choices(question).find((c) => c.value === value)?.label;
  if (!label) return value;
  return question.type === "multiple-choice" ? `${value}. ${label}` : label;
}
