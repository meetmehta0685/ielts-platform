import { z } from "zod";
import { completeJson } from "@/lib/ai";
import { readBody, route } from "@/lib/api";
import { limitMark, withOverallBand, writingReplySchema } from "@/lib/marking";
import { countWords } from "@/lib/utils";
import { MIN_ESSAY_WORDS, PAPERS } from "@/lib/writing";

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
Their target is Band ${targetBand}; give specific feedback that helps them reach it, speaking to them as "you".
Judge first whether the response answers the question it was set. One about something else gets 3 or less for task_response, and
one that leaves part of the question out gets 5 or less, however good the English is. A response well under the minimum length is
limited too: it has not developed its ideas. The other three criteria are marked only on the English that is
there: fluent, accurate writing on the wrong subject still scores high on them. When either applies, the first
of the improvements says so.
Give each mistake its own correction: two mistakes in one sentence are two corrections, each quoting only a few words around it.
Change nothing your explanation doesn't cover, and leave words that are right as they are.
Only list a correction where the words are wrong and your version differs from theirs. Plain sentences, no emoji.
Explain each correction as a good teacher would, so the learner can apply it next time. Say what the rule is and how it applies
here, never just its name: "“People” is plural, so the verb takes no s.", not "Subject-verb agreement.".

Reply with a JSON object only, in this shape. Scores run from 0 to 9 in steps of 0.5.
{
  "answers_question": "yes", "partly" or "no",
  "task_response": number, // task achievement for Task 1
  "coherence_cohesion": number,
  "lexical_resource": number,
  "grammatical_range_accuracy": number,
  "feedback_json": {
    "corrections": [
      { "original": "the shortest phrase, copied exactly from the essay, that contains the error", "correction": "the corrected words", "explanation": "the rule behind it, in one plain sentence" }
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

  const words = countWords(submission.essay);
  const reply = await completeJson(writingReplySchema, [
    { role: "system", content: systemPrompt(profile?.target_band ?? 7) },
    {
      role: "user",
      content: `IELTS WRITING ${submission.task_type === "task1" ? "TASK 1" : "TASK 2"}
QUESTION:
${submission.prompt}

CANDIDATE'S RESPONSE (${words} words, where at least ${PAPERS[submission.task_type].minWords} were asked for):
${submission.essay}`,
    },
  ]);

  const { data, error } = await supabase
    .from("writing_submissions")
    .insert({ user_id: user.id, ...submission, ...withOverallBand(limitMark(reply, submission.task_type, words)) })
    .select("id, band_score")
    .single();
  if (error) throw error;
  return Response.json(data);
});
