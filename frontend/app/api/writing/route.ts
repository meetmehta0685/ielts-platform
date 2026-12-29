import { z } from "zod";
import { completeJson } from "@/lib/ai";
import { readBody, route } from "@/lib/api";
import { withOverallBand, writingMarkSchema } from "@/lib/marking";
import { countWords } from "@/lib/utils";
import { MIN_ESSAY_WORDS } from "@/lib/writing";

export const maxDuration = 120;

const bodySchema = z.object({
  task_type: z.enum(["task1", "task2"]),
  prompt: z.string().trim().min(10, "The question is too short to mark against.").max(4000, "The question is too long."),
  essay: z
    .string()
    .max(20_000, "The essay is too long to mark.")
    .refine((essay) => countWords(essay) >= MIN_ESSAY_WORDS, `Marking needs at least ${MIN_ESSAY_WORDS} words.`),
});

const systemPrompt = (targetBand: number) => `You are an experienced IELTS Writing examiner.
Mark the candidate's response strictly against the official band descriptors.
Their target is Band ${targetBand}; give specific feedback that helps them reach it.

Reply with a JSON object only, in this shape. Scores run from 0 to 9 in steps of 0.5.
{
  "task_response": number, // task achievement for Task 1
  "coherence_cohesion": number,
  "lexical_resource": number,
  "grammatical_range_accuracy": number,
  "feedback_json": {
    "corrections": [
      { "original": "the shortest phrase, copied exactly from the essay, that contains the error", "correction": "the corrected words", "explanation": "why, in one sentence" }
    ],
    "vocabulary_suggestions": [
      { "original": "a basic or repeated word from the essay", "suggestion": "a more precise alternative", "explanation": "why it is better, in one sentence" }
    ],
    "improved_essay": "a Band 8.5+ rewrite that keeps the candidate's own ideas",
    "improvements": ["the most useful next step", "another next step"]
  }
}`;

export const POST = route(async ({ request, user, supabase }) => {
  const submission = await readBody(request, bodySchema);
  const { data: profile } = await supabase.from("profiles").select("target_band").eq("id", user.id).maybeSingle();

  const mark = await completeJson(writingMarkSchema, [
    { role: "system", content: systemPrompt(profile?.target_band ?? 7) },
    {
      role: "user",
      content: `IELTS WRITING ${submission.task_type === "task1" ? "TASK 1" : "TASK 2"}
QUESTION:
${submission.prompt}

CANDIDATE'S RESPONSE:
${submission.essay}`,
    },
  ]);

  const { data, error } = await supabase
    .from("writing_submissions")
    .insert({ user_id: user.id, ...submission, ...withOverallBand(mark) })
    .select("id, band_score")
    .single();
  if (error) throw error;
  return Response.json(data);
});
