import { ApiError, route } from "@/lib/api";
import { cleanTranscript } from "@/lib/transcript";

export const maxDuration = 60;

export const POST = route(async ({ request }) => {
  const audio = (await request.formData()).get("audio");
  if (!(audio instanceof File) || audio.size === 0) throw new ApiError(400, "No recording was received.");

  const form = new FormData();
  form.append("file", audio);
  form.append("model", "whisper-large-v3");
  form.append("language", "en");
  form.append("prompt", "IELTS speaking test answer, with natural pauses and fillers like um, uh, well, like.");

  const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: form,
    signal: AbortSignal.timeout(50_000),
  });
  if (!response.ok) {
    console.error("[Whisper]", response.status, await response.text());
    throw new ApiError(502, "Your recording could not be transcribed. Try again in a minute.");
  }
  const { text } = await response.json();
  return Response.json({ transcript: cleanTranscript(text) });
});
