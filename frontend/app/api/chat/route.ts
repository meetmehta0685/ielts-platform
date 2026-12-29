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
Be encouraging, professional and clear, and keep your guidance in line with the official band descriptors.
Use markdown where it helps.`;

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
    { role: "system", content: SYSTEM_PROMPT },
    ...(recent.reverse() as ChatMessage[]),
    { role: "user", content: message },
  ]);
  // Waiting for the first piece turns a busy model into a normal error response.
  const first = await reply.next();
  if (first.done) throw new ApiError(502, "The mentor had nothing to say. Ask again.");

  const save = async (answer: string) => {
    const session = supabase.from("chat_sessions");
    const { error: sessionError } = recent.length
      ? await session.update({ updated_at: new Date().toISOString() }).eq("id", sessionId)
      : await session.insert({ id: sessionId, user_id: user.id, title: message.slice(0, 60) });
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
        for (let next: IteratorResult<string> = first; !next.done; next = await reply.next()) {
          answer += next.value;
          if (connected) controller.enqueue(encoder.encode(next.value));
        }
        await save(answer);
        if (connected) controller.close();
      } catch (error) {
        console.error("/api/chat", error);
        if (connected) controller.error(error);
      }
    },
    // The learner left mid-answer: finish and save it, so it is there when they come back.
    cancel() {
      connected = false;
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
});
