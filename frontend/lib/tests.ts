import "server-only";
import listeningTests from "@/data/listening.json";
import readingTests from "@/data/reading.json";
import type { ListeningTest, Question, ReadingTest } from "./exam";

type KeyedQuestion = Question & { answer: string };
type WithKey<T> = Omit<T, "questions"> & { questions: KeyedQuestion[] };

/** The bundled papers with their answer keys and transcripts, which must never reach the browser before marking. */
export const TESTS = {
  reading: readingTests as WithKey<ReadingTest>[],
  listening: listeningTests as (WithKey<ListeningTest> & { transcript: string })[],
};

export const TEST_TABLES = { reading: "reading_attempts", listening: "listening_attempts" } as const;

const pick = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)];

const withoutKey = (questions: KeyedQuestion[]): Question[] =>
  questions.map(({ id, type, text, options }) => ({ id, type, text, options }));

/** A random paper, safe to send to the browser. */
export function pickReadingTest(): ReadingTest {
  const test = pick(TESTS.reading);
  return { ...test, questions: withoutKey(test.questions) };
}

export function pickListeningTest(): ListeningTest {
  const { id, title, minutes, instructions, audioUrl, questions } = pick(TESTS.listening);
  return { id, title, minutes, instructions, audioUrl, questions: withoutKey(questions) };
}
