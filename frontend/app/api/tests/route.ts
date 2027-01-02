import { z } from "zod";
import { completeJson } from "@/lib/ai";
import { ApiError, readBody, route } from "@/lib/api";
import { rawScoreToBand } from "@/lib/bands";
import { answerLabel, grade, isAnswered, type Answers, type KeyedQuestion } from "@/lib/exam";
import { TESTS, TEST_TABLES } from "@/lib/tests";

export const maxDuration = 60;

const bodySchema = z.object({
  module: z.enum(["reading", "listening"]),
  test_id: z.string(),
  answers: z.record(z.string(), z.string().max(200, "That answer is too long.")),
});

/** One sentence per missed question. A bonus: the score never waits long for it, or fails with it. */
async function explain(missed: KeyedQuestion[], answers: Answers, source: string) {
  if (missed.length === 0) return {};
  const list = missed.map(
    (q) => `Question ${q.id}: ${q.text}
Student's answer: ${answers[q.id]?.trim() ? answerLabel(q, answers[q.id]) : "left blank"}
Correct answer: ${answerLabel(q, q.answer)}`,
  );
  try {
    return await completeJson(
      z.record(z.string(), z.string()),
      [
        {
          role: "system",
          content: `You are an IELTS coach. For each question the student missed, explain in one sentence, from the text, why the correct answer is right.
Reply with a JSON object only, mapping each question number to its explanation, like { "1": "..." }.`,
        },
        { role: "user", content: [source, ...list].join("\n\n") },
      ],
      20_000,
    );
  } catch (error) {
    console.warn("[Tests] No explanations:", error);
    return {};
  }
}

export const POST = route(async ({ request, user, supabase }) => {
  const { module, test_id, answers } = await readBody(request, bodySchema);
  const test = TESTS[module].find((t) => t.id === test_id);
  if (!test) throw new ApiError(404, "That test no longer exists.");

  // A paper nobody wrote on says nothing about their English, and would drag every average down.
  if (!test.questions.some((q) => isAnswered(answers, q.id))) throw new ApiError(400, "There are no answers to mark.");

  const { score, details } = grade(test.questions, answers);
  const total = test.questions.length;
  const missed = test.questions.filter((q) => !details[q.id].correct);

  const source =
    "passage" in test
      ? `PASSAGE:\n${test.passage.text}`
      : `TRANSCRIPT OF THE RECORDING (the student heard it, so call it “the recording”, never “the passage”):\n${test.transcript}`;

  const { data, error } = await supabase
    .from(TEST_TABLES[module])
    .insert({
      user_id: user.id,
      test_title: test.title,
      score,
      total_questions: total,
      band_score: rawScoreToBand(module, score, total),
      answers_json: details,
      explanations_json: await explain(missed, answers, source),
    })
    .select("id, band_score")
    .single();
  if (error) throw error;
  return Response.json(data);
});
