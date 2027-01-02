import { z } from "zod";
import { completeJson } from "@/lib/ai";
import { readBody, route } from "@/lib/api";
import { speakingMarkSchema, withOverallBand } from "@/lib/marking";
import { INTERVIEW_CARD_TEXT, MIN_ANSWER_WORDS, SPEAKING_PARTS } from "@/lib/speaking";
import { countWords } from "@/lib/utils";

export const maxDuration = 120;

const bodySchema = z.object({
  /** null marks the mock test's whole three-part interview. */
  part: z.union([z.literal(1), z.literal(2), z.literal(3)]).nullable(),
  transcript: z
    .string()
    .max(20_000, "The answer is too long to mark.")
    .refine((text) => countWords(text) >= MIN_ANSWER_WORDS, "There was not enough speech to mark."),
});

const systemPrompt = (targetBand: number) => `You are an experienced IELTS Speaking examiner.
Mark the candidate's transcribed speech strictly against the official band descriptors.
You only have a written transcript and have heard nothing. Estimate the pronunciation score from the fluency of the words,
but never comment on how anything sounded: no remarks on pauses, pace, stress, intonation, accent or clarity.
Their target is Band ${targetBand}; give specific feedback that helps them reach it, quoting their own words.
Write to them as "you", never "the candidate". Plain sentences, no emoji.

Reply with a JSON object only, in this shape. Scores run from 0 to 9 in steps of 0.5.
{
  "fluency_coherence": number,
  "lexical_resource": number,
  "grammatical_range": number,
  "pronunciation": number,
  "feedback_json": {
    "examiner_comments": "a paragraph on the main strengths and weaknesses",
    "improvements": ["the most useful thing to change", "another thing to change"]
  }
}`;

export const POST = route(async ({ request, user, supabase }) => {
  const { part, transcript } = await readBody(request, bodySchema);
  const prompt = SPEAKING_PARTS.find((p) => p.part === part)?.question ?? INTERVIEW_CARD_TEXT;
  const { data: profile } = await supabase.from("profiles").select("target_band").eq("id", user.id).maybeSingle();

  const mark = await completeJson(speakingMarkSchema, [
    { role: "system", content: systemPrompt(profile?.target_band ?? 7) },
    {
      role: "user",
      content: `${
        part
          ? `IELTS SPEAKING PART ${part}\nQUESTION: ${prompt}`
          : `FULL IELTS SPEAKING INTERVIEW, PARTS 1 TO 3 (candidate's side only)\nPART 2 CARD: ${prompt}`
      }

CANDIDATE:
${transcript}`,
    },
  ]);

  const { data, error } = await supabase
    .from("speaking_submissions")
    .insert({ user_id: user.id, part, prompt, transcript, ...withOverallBand(mark) })
    .select("id, band_score")
    .single();
  if (error) throw error;
  return Response.json(data);
});
