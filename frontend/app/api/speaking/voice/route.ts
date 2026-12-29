import { ApiError, route } from "@/lib/api";
import { SPEAKING_PARTS } from "@/lib/speaking";

/** The examiner reading a part's question aloud. The page uses the browser's own voice if this fails. */
export const GET = route(async ({ request }) => {
  const part = Number(new URL(request.url).searchParams.get("part"));
  const question = SPEAKING_PARTS.find((p) => p.part === part)?.question;
  const key = process.env.ELEVENLABS_API_KEY;
  if (!question || !key) throw new ApiError(404, "No examiner voice for this question.");

  const voice = process.env.ELEVENLABS_VOICE_ID || "EXAVITQu4vr4xnSDxMaL";
  const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ text: question, model_id: "eleven_flash_v2_5" }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    console.error("[ElevenLabs]", response.status, await response.text());
    throw new ApiError(502, "The examiner's voice is unavailable.");
  }
  return new Response(response.body, {
    headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=86400" },
  });
});
