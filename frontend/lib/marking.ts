import { z } from "zod";
import { overallBand } from "./bands.ts";
import { PAPERS, type WritingTask } from "./writing.ts";

const band = z
  .number()
  .min(0)
  .max(9)
  .transform((n) => Math.round(n * 2) / 2);

const correction = z.object({ original: z.string(), correction: z.string(), explanation: z.string() });
export type Correction = z.infer<typeof correction>;

/** The marker sometimes lists a phrase only to say it was fine. Those are not corrections. */
export const realCorrections = (corrections: Correction[]) => corrections.filter((c) => c.original.trim() !== c.correction.trim());

/** What an essay is given. Field names match the `writing_submissions` columns. */
const writingMarkSchema = z.object({
  task_response: band,
  coherence_cohesion: band,
  lexical_resource: band,
  grammatical_range_accuracy: band,
  feedback_json: z.object({
    corrections: z.array(correction).transform(realCorrections),
    vocabulary_suggestions: z.array(z.object({ original: z.string(), suggestion: z.string(), explanation: z.string() })),
    improved_essay: z.string(),
    improvements: z.array(z.string()),
  }),
});

/** What the marker returns for an essay: the marks, and whether it answers the question it was set. */
export const writingReplySchema = writingMarkSchema.extend({ answers_question: z.enum(["yes", "partly", "no"]).catch("yes") });

/** The most an answer can get for a share of the words asked for: for its task, and for each other criterion. */
const LENGTH_LIMITS = [
  { share: 0.95, task: 9, others: 9 },
  { share: 0.8, task: 6, others: 9 },
  { share: 0.6, task: 5, others: 7 },
  { share: 0.4, task: 4, others: 6 },
  { share: 0, task: 3, others: 5 },
];
const RELEVANCE_LIMITS = { yes: 9, partly: 5, no: 3 };

/** Holds the marks to what a short answer, or one to another question, can get, and has the first next step say so. */
export function limitMark({ answers_question, ...mark }: z.infer<typeof writingReplySchema>, task: WritingTask, words: number) {
  const { minWords } = PAPERS[task];
  const length = LENGTH_LIMITS.find(({ share }) => words >= share * minWords)!;
  const { improvements } = mark.feedback_json;
  const steps = [
    answers_question !== "yes" &&
      !improvements.some((step) => /\b(question|topic|task|prompt)\b/i.test(step)) &&
      (answers_question === "no"
        ? "Answer the question that was set. This is about something else, and that holds the whole band down."
        : "Answer every part of the question. This covers only some of it, which limits the band."),
    length.task < 9 &&
      !improvements.some((step) => /\b\d+ words\b/i.test(step)) &&
      `Write at least ${minWords} words. This has ${words}, which limits the band however good the English is.`,
  ].filter((step) => step !== false);
  return {
    ...mark,
    task_response: Math.min(mark.task_response, length.task, RELEVANCE_LIMITS[answers_question]),
    coherence_cohesion: Math.min(mark.coherence_cohesion, length.others),
    lexical_resource: Math.min(mark.lexical_resource, length.others),
    grammatical_range_accuracy: Math.min(mark.grammatical_range_accuracy, length.others),
    feedback_json: { ...mark.feedback_json, improvements: [...steps, ...improvements] },
  };
}

/** Words about how an answer sounded. "Stress" alone can be what the learner talked about, so it needs its company. */
const SOUND =
  /\b(pronunciation|pronounc\w+|mispronounc\w+|intonation|accent|rhythm|pac(e|ing)|paus(e|es|ed|ing)|(word|sentence) stress|stress (patterns?|and)|stressed syllables?|audib\w+|speaking (speed|rate))\b/i;

/** Drops the sentences about sound. The marker reads a transcript and is told not to write them, but sometimes does. */
export const withoutSound = (text: string) =>
  text.replace(/[^.!?]+(?:[.!?]+["”’)]*\s*|$)/g, (sentence) => (SOUND.test(sentence) ? "" : sentence)).trim();

/** What the marker returns for a spoken answer. Field names match the `speaking_submissions` columns. */
export const speakingMarkSchema = z.object({
  fluency_coherence: band,
  lexical_resource: band,
  grammatical_range: band,
  pronunciation: band,
  feedback_json: z.object({
    // With nothing left once those are gone, the answer is marked again.
    examiner_comments: z.string().transform(withoutSound).pipe(z.string().min(1)),
    improvements: z.array(z.string().transform(withoutSound)).transform((steps) => steps.filter(Boolean)),
  }),
});

/** Adds the overall band, worked out from the four criteria instead of asked of the model. */
export function withOverallBand<T extends { feedback_json: unknown } & Record<string, unknown>>(mark: T) {
  const criteria = Object.values(mark).filter((value) => typeof value === "number");
  return { ...mark, band_score: overallBand(criteria) };
}

export type WritingSubmission = z.infer<typeof writingMarkSchema> & {
  task_type: "task1" | "task2";
  prompt: string;
  essay: string;
  band_score: number;
};

export type SpeakingSubmission = z.infer<typeof speakingMarkSchema> & {
  part: 1 | 2 | 3 | null;
  prompt: string;
  transcript: string;
  band_score: number;
};

/** A position between two letters or digits, where no quoted phrase can start or end. */
const INSIDE_WORD = String.raw`(?<=[\p{L}\p{N}])(?=[\p{L}\p{N}])`;

/** Where a phrase first appears as whole words, or -1. */
function findPhrase(text: string, phrase: string): number {
  const literal = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return phrase ? text.search(new RegExp(`(?!${INSIDE_WORD})${literal}(?!${INSIDE_WORD})`, "u")) : -1;
}

/** Words swapped for others. Either side can be empty, for words added or taken out. */
export type Change = { from: string; to: string };
/** A correction laid over the phrase it quotes: what stays as it was written, and what changes. */
export type MarkedPhrase = { explanation: string; parts: (string | Change)[] };

const words = (text: string) => text.split(/\s+/).filter(Boolean);

/** For every pair of places in two word lists, how many words the rest of them share, in order. */
function sharedWords(a: string[], b: string[]): number[][] {
  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  return table;
}

/** Past this a marker has rewritten the passage, and comparing it word by word says nothing. */
const LONGEST_PHRASE = 80;

/** Compares a correction with its phrase word by word, so only what changed is struck. */
function markPhrase({ original, correction, explanation }: Correction): MarkedPhrase {
  const a = words(original);
  const b = words(correction);
  const whole: MarkedPhrase = { explanation, parts: [{ from: original, to: correction }] };
  if (a.length > LONGEST_PHRASE || b.length > LONGEST_PHRASE) return whole;
  const shared = sharedWords(a, b);
  // With little in common it is a new phrase, and easier to read as one.
  if (shared[0][0] < a.length * 0.4) return whole;

  const parts: (string | Change)[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    const startA = i;
    const startB = j;
    while (i < a.length && a[i] === b[j]) {
      i++;
      j++;
    }
    if (i > startA) {
      parts.push(a.slice(startA, i).join(" "));
      continue;
    }
    while ((i < a.length || j < b.length) && !(i < a.length && a[i] === b[j])) {
      if (j === b.length || (i < a.length && shared[i + 1][j] >= shared[i][j + 1])) i++;
      else j++;
    }
    parts.push({ from: a.slice(startA, i).join(" "), to: b.slice(startB, j).join(" ") });
  }
  return { explanation, parts };
}

const isChange = (part: string | Change): part is Change => typeof part !== "string";
const bare = (text: string) => words(text.toLowerCase()).map((word) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""));

/** Whether an explanation is about a change: one of its words is quoted there, or said, where nothing is quoted. */
function explains(explanation: string, { from, to }: Change): boolean {
  const quoted = [...explanation.matchAll(/(?<!\p{L})[“‘"'](.+?)[”’"'](?!\p{L})/gu)].map((match) => match[1]).join(" ");
  const said = new Set(bare(quoted || explanation));
  return [...bare(from), ...bare(to)].some((word) => word && said.has(word));
}

/** Two forms of one word, such as "expects" and "expect". */
const sameWord = ({ from, to }: Change) => {
  const [a, b] = [bare(from).join(" "), bare(to).join(" ")];
  const start = Math.min(3, a.length, b.length);
  return start > 1 && a.slice(0, start) === b.slice(0, start);
};

/**
 * Gives each change in a correction a place and a note of its own. Where the explanation is about one of several,
 * the others are only kept if they speak for themselves: nobody should have a word struck without knowing why.
 * `before` and `after` count the words of the original on either side.
 */
function separate({ parts, explanation }: MarkedPhrase): { phrase: MarkedPhrase; before: number; after: number }[] {
  const changes = parts.filter(isChange);
  const count = (some: (string | Change)[]) => words(some.map((part) => (isChange(part) ? part.from : part)).join(" ")).length;
  // A word taken out in one place and put back in another has moved, and that is one change.
  const added = new Set(changes.flatMap(({ from, to }) => (from ? [] : bare(to))));
  const moved = changes.some(({ from, to }) => !to && bare(from).some((word) => added.has(word)));
  if (changes.length < 2 || moved) {
    const first = parts.findIndex(isChange);
    const last = parts.findLastIndex(isChange);
    return [
      {
        phrase: { explanation, parts: parts.slice(first, last + 1) },
        before: count(parts.slice(0, first)),
        after: count(parts.slice(last + 1)),
      },
    ];
  }
  const explained = changes.filter((change) => explains(explanation, change));
  return parts.flatMap((part, i) => {
    if (!isChange(part)) return [];
    const why = explained.length === 0 || explained.includes(part);
    if (!why && !sameWord(part)) return [];
    return [
      {
        phrase: { explanation: why ? explanation : "", parts: [part] },
        before: count(parts.slice(0, i)),
        after: count(parts.slice(i + 1)),
      },
    ];
  });
}

/**
 * Splits an essay around its corrections, in reading order. A correction whose words are not in the essay,
 * or overlap an earlier one, is `unplaced`, unless it only repeats one that has its place.
 */
export function applyCorrections(essay: string, corrections: Correction[]) {
  const unplaced: MarkedPhrase[] = [];
  const found: { phrase: MarkedPhrase; start: number; end: number }[] = [];
  for (const quoted of corrections) {
    const at = findPhrase(essay, quoted.original);
    const correction = settleEnding(quoted, at < 0 ? "" : (essay[at + quoted.original.length] ?? ""));
    if (words(correction.original).join(" ") === words(correction.correction).join(" ")) continue;
    for (const { phrase, before, after } of separate(markPhrase(correction))) {
      if (at < 0) {
        unplaced.push(phrase);
        continue;
      }
      const start = at + (before ? lengthOfFirst(correction.original, before) : 0);
      const end = at + correction.original.length - (after ? lengthOfLast(correction.original, after) : 0);
      const [first] = phrase.parts as [Change];
      // Nothing of the essay lies under an added word, so it brings its own space where there is none.
      if (!first.from) first.to = `${/\S/.test(essay[start - 1] ?? " ") ? " " : ""}${first.to}${/\S/.test(essay[end] ?? " ") ? " " : ""}`;
      found.push({ phrase, start, end });
    }
  }
  found.sort((a, b) => a.start - b.start);

  const pieces: (string | MarkedPhrase)[] = [];
  let last = 0;
  for (const { phrase, start, end } of found) {
    if (start < last) {
      unplaced.push(phrase);
      continue;
    }
    pieces.push(essay.slice(last, start), phrase);
    last = end;
  }
  pieces.push(essay.slice(last));
  const key = ({ from, to }: Change) => `${from}>${to.trim()}`;
  const changes = ({ parts }: MarkedPhrase) => parts.filter((part) => typeof part !== "string").map(key);
  const placed = new Set(pieces.flatMap((piece) => (typeof piece === "string" ? [] : changes(piece))));
  return { pieces, unplaced: unplaced.filter((phrase) => !changes(phrase).every((change) => placed.has(change))) };
}

/** The length of a phrase's first `count` words and the space after them. */
const lengthOfFirst = (phrase: string, count: number) => [...phrase.matchAll(/\S+/g)][count]?.index ?? phrase.length;
/** The length of a phrase's last `count` words and the space before them. */
const lengthOfLast = (phrase: string, count: number) => {
  const before = [...phrase.matchAll(/\S+/g)].at(-count - 1);
  return before ? phrase.length - before.index - before[0].length : phrase.length;
};

/** The marker often drops a full stop its quote ends with, or adds one the essay already has. Neither is a correction. */
function settleEnding(correction: Correction, next: string): Correction {
  const ending = (text: string) => text.match(/[.!?,;:]$/)?.[0] ?? "";
  const original = correction.original.trim();
  const fixed = correction.correction.trim();
  if (!fixed || /full stop|period|comma|punctuation|sentence/i.test(correction.explanation)) return correction;
  if (ending(original) && !ending(fixed)) return { ...correction, correction: fixed + ending(original) };
  if (!ending(original) && ending(fixed) && /[.!?,;:]/.test(next)) return { ...correction, correction: fixed.slice(0, -1) };
  return correction;
}
