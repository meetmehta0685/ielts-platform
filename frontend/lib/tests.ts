import "server-only";
import listeningTests from "@/data/listening.json";
import readingTests from "@/data/reading.json";
import type { KeyedQuestion, ListeningTest, Question, ReadingTest } from "./exam";

type WithKey<T> = Omit<T, "questions"> & { questions: KeyedQuestion[] };

/** The bundled papers with their answer keys and transcripts, which must never reach the browser before marking. */
export const TESTS = {
  reading: readingTests as WithKey<ReadingTest>[],
  listening: listeningTests as (WithKey<ListeningTest> & { transcript: string })[],
};

export const TEST_TABLES = { reading: "reading_attempts", listening: "listening_attempts" } as const;

const withoutKey = (questions: KeyedQuestion[]): Question[] =>
  questions.map(({ id, type, text, options }) => ({ id, type, text, options }));

/** Every paper, safe to send to the browser. */
export const readingPapers = (): ReadingTest[] =>
  TESTS.reading.map(({ id, title, minutes, passage, questions }) => ({
    id,
    title,
    minutes,
    passage,
    questions: withoutKey(questions),
  }));

export const listeningPapers = (): ListeningTest[] =>
  TESTS.listening.map(({ id, title, minutes, instructions, audioUrl, peaks, questions }) => ({
    id,
    title,
    minutes,
    instructions,
    audioUrl,
    peaks,
    questions: withoutKey(questions),
  }));

/** The papers with the ones this learner has not sat first. `taken` holds the titles of those they have. */
export const freshFirst = <T extends { title: string }>(papers: T[], taken: string[]): T[] =>
  papers.toSorted((a, b) => Number(taken.includes(a.title)) - Number(taken.includes(b.title)));
