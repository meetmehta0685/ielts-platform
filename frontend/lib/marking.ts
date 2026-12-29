import { z } from "zod";
import { overallBand } from "./bands.ts";

const band = z.number().min(0).max(9).transform((n) => Math.round(n * 2) / 2);

const correction = z.object({ original: z.string(), correction: z.string(), explanation: z.string() });

/** What the marker returns for an essay. Field names match the `writing_submissions` columns. */
export const writingMarkSchema = z.object({
  task_response: band,
  coherence_cohesion: band,
  lexical_resource: band,
  grammatical_range_accuracy: band,
  feedback_json: z.object({
    corrections: z.array(correction),
    vocabulary_suggestions: z.array(
      z.object({ original: z.string(), suggestion: z.string(), explanation: z.string() })
    ),
    improved_essay: z.string(),
    improvements: z.array(z.string()),
  }),
});

/** What the marker returns for a spoken answer. Field names match the `speaking_submissions` columns. */
export const speakingMarkSchema = z.object({
  fluency_coherence: band,
  lexical_resource: band,
  grammatical_range: band,
  pronunciation: band,
  feedback_json: z.object({ examiner_comments: z.string(), improvements: z.array(z.string()) }),
});

/** Adds the overall band, worked out from the four criteria instead of asked of the model. */
export function withOverallBand<T extends { feedback_json: unknown } & Record<string, unknown>>(mark: T) {
  const criteria = Object.values(mark).filter((value) => typeof value === "number");
  return { ...mark, band_score: overallBand(criteria) };
}

type Correction = z.infer<typeof correction>;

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

/**
 * Splits an essay around its corrections, in reading order. A correction whose words are not in the
 * essay, or overlap an earlier one, is left out.
 */
export function applyCorrections(essay: string, corrections: Correction[]): (string | Correction)[] {
  const found = corrections
    .map((correction) => ({ correction, start: findPhrase(essay, correction.original) }))
    .filter(({ start }) => start >= 0)
    .sort((a, b) => a.start - b.start);

  const pieces: (string | Correction)[] = [];
  let end = 0;
  for (const { correction, start } of found) {
    if (start < end) continue;
    pieces.push(essay.slice(end, start), correction);
    end = start + correction.original.length;
  }
  pieces.push(essay.slice(end));
  return pieces;
}
