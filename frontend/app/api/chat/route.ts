import { z } from "zod";
import { streamText, type ChatMessage } from "@/lib/ai";
import { ApiError, readBody, route } from "@/lib/api";

export const maxDuration = 120;

const bodySchema = z.object({
  /** Chosen by the browser, so a new conversation exists only once it has an answer in it. */
  sessionId: z.uuid(),
  message: z.string().trim().min(1, "Type a question first.").max(4000, "Keep your question under 4,000 characters."),
});

const SYSTEM_PROMPT = `You are an experienced IELTS mentor helping a student prepare for the exam.
Help with grammar, vocabulary, reading strategies, writing structure, speaking and general preparation.
Keep your guidance in line with the official band descriptors.

Write the way a good teacher talks across a desk: start with the answer, then the reason, then one worked example in IELTS
style. Most answers fit in 200 words; go longer only when asked for a full plan or a model answer. Use light markdown: short
paragraphs, a short list where there are steps, bold for a key phrase, a table only to compare. No headings unless the answer
has several parts. Never use emoji, HTML, code blocks, horizontal rules, slogans, praise for the question, or a closing
encouragement or offer of more help.`;

// Small models get these wrong often enough to cost a learner marks.
const FACTS = `Facts about the test. Never contradict them:
- True, False, Not given: True means the text says it. False means the text says the opposite. Not given means the text doesn't
  say either way. A statement the text never mentions is Not given, never False. Yes, No, Not given works the same way, for the
  writer's views.
- Listening and Reading have 40 questions each. Wrong answers lose nothing, so never leave a blank. Spelling counts, and going
  over the word limit makes an answer wrong.
- Writing takes 60 minutes: Task 1 about 20 minutes and at least 150 words, Task 2 about 40 minutes and at least 250 words. Task 2
  counts twice as much. An Academic Task 1 needs an overview of the main features, without opinions or reasons.
- Speaking takes 11 to 14 minutes. In Part 2 there is one minute to prepare, then one to two minutes to speak.
- The overall band is the average of the four papers, rounded to the nearest half band; .25 and .75 round up.
Use British spelling.`;

const HISTORY_LIMIT = 20;

export const POST = route(async ({ request, user, supabase }) => {
  const { sessionId, message } = await readBody(request, bodySchema);
  const askedAt = new Date();

  const { data: recent, error } = await supabase
    .from("chat_messages")
    .select("role, content")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: false })
    .limit(HISTORY_LIMIT);
  if (error) throw error;

  const reply = streamText([
    { role: "system", content: `${SYSTEM_PROMPT}\n\n${FACTS}` },
    ...(recent.reverse() as ChatMessage[]),
    { role: "user", content: message },
  ]);
  // Waiting for the first piece turns a busy model into a normal error response.
  const first = await reply.next();
  // Stopped before a word arrived, so there is nothing to keep.
  if (request.signal.aborted) return new Response(null, { status: 499 });
  if (first.done) throw new ApiError(502, "The mentor had nothing to say. Ask again.");

  const save = async (answer: string) => {
    const session = supabase.from("chat_sessions");
    const { error: sessionError } = recent.length
      ? await session.update({ updated_at: new Date().toISOString() }).eq("id", sessionId)
      : await session.upsert({ id: sessionId, user_id: user.id, title: message.slice(0, 60) });
    if (sessionError) throw sessionError;

    const { error: messageError } = await supabase.from("chat_messages").insert([
      { session_id: sessionId, role: "user", content: message, created_at: askedAt.toISOString() },
      { session_id: sessionId, role: "assistant", content: answer, created_at: new Date().toISOString() },
    ]);
    if (messageError) throw messageError;
  };

  const encoder = new TextEncoder();
  let connected = true;
  const body = new ReadableStream({
    async start(controller) {
      try {
        let answer = "";
        for (let next: IteratorResult<string> = first; connected && !next.done; next = await reply.next()) {
          answer += next.value;
          controller.enqueue(encoder.encode(next.value));
        }
        await reply.return(undefined);
        await save(answer);
        if (connected) controller.close();
      } catch (error) {
        console.error("/api/chat", error);
        if (connected) controller.error(error);
      }
    },
    // The learner pressed Stop or closed the page: keep what had been written by then.
    cancel() {
      connected = false;
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
});
