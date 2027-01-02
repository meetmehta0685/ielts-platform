import "server-only";
import type { z } from "zod";
import { ApiError } from "./api";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

// Free tiers cap each model separately, so a request walks this list until one answers. OpenRouter's free tier
// allows the fewest requests a day, so it goes last.
const GROQ = { url: "https://api.groq.com/openai/v1/chat/completions", key: "GROQ_API_KEY" };
const PROVIDERS: { url: string; key: string; params: Record<string, unknown> }[] = [
  { ...GROQ, params: { model: "openai/gpt-oss-120b", reasoning_effort: "low" } },
  { ...GROQ, params: { model: "qwen/qwen3.8-27b", reasoning_format: "hidden" } },
  { ...GROQ, params: { model: "openai/gpt-oss-20b", reasoning_effort: "low" } },
  {
    url: "https://openrouter.ai/api/v1/chat/completions",
    key: "OPENROUTER_API_KEY",
    params: { models: ["google/gemma-4-31b-it:free", "google/gemma-4-26b-a4b-it:free"] },
  },
];

async function request(params: Record<string, unknown>, signal: AbortSignal): Promise<Response> {
  for (const provider of PROVIDERS) {
    const key = process.env[provider.key];
    if (!key) continue;
    try {
      const response = await fetch(provider.url, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ ...provider.params, ...params }),
        signal,
      });
      if (response.ok) return response;
      // Cut short, because Groq's error can quote the whole reply and with it the learner's work.
      console.warn("[AI]", provider.params, response.status, (await response.text()).slice(0, 200));
    } catch (error) {
      console.warn("[AI]", provider.params, error);
      if (signal.aborted) break;
    }
  }
  throw new ApiError(503, "The AI is busy right now. Try again in a minute.");
}

/**
 * Asks for JSON and validates it, trying once more when the reply does not fit the schema. `fault` can say what is wrong
 * with a reply that fits: the model is told and tries again, and if that is no better the reply still does.
 */
export async function completeJson<T>(
  schema: z.ZodType<T>,
  messages: ChatMessage[],
  timeoutMs = 100_000,
  fault?: (reply: T) => string | null,
): Promise<T> {
  const signal = AbortSignal.timeout(timeoutMs);
  let usable: { reply: T } | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await request({ messages, response_format: { type: "json_object" } }, signal).catch((error) => {
      if (usable) return null;
      throw error;
    });
    if (!response) break;
    const reply: string = (await response.json()).choices?.[0]?.message?.content ?? "";
    try {
      // Some models wrap the object in a code fence or a sentence.
      const parsed = schema.parse(JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1)));
      const wrong = fault?.(parsed);
      if (!wrong) return parsed;
      console.warn("[AI] Asked to improve a reply:", wrong);
      usable = { reply: parsed };
      messages = [
        ...messages,
        { role: "assistant", content: reply },
        { role: "user", content: `${wrong} Send the whole JSON object again, corrected.` },
      ];
    } catch (error) {
      console.warn("[AI] Unusable reply:", error);
    }
  }
  if (usable) return usable.reply;
  throw new ApiError(502, "The AI sent back an answer we could not read. Try again.");
}

/** Yields the reply piece by piece as the model writes it. */
export async function* streamText(messages: ChatMessage[]): AsyncGenerator<string> {
  const response = await request({ messages, stream: true }, AbortSignal.timeout(100_000));
  let buffer = "";
  for await (const chunk of response.body!.pipeThrough(new TextDecoderStream())) {
    const lines = (buffer + chunk).split("\n");
    buffer = lines.pop()!;
    for (const line of lines) {
      if (!line.startsWith("data: ") || line.startsWith("data: [DONE]")) continue;
      const event = JSON.parse(line.slice(6));
      if (event.error) throw new Error(event.error.message);
      const token = event.choices?.[0]?.delta?.content;
      if (token) yield token;
    }
  }
}
