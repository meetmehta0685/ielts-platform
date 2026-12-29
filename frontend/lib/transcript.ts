/** What Whisper writes when it is given silence. */
const SILENCE = /^(thank you( very much| for watching)?|thanks for watching|(please )?subscribe( to my channel)?|you|bye)$/;

const normalise = (sentence: string) => sentence.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").trim();

/** Removes Whisper's two habits: inventing sign-offs over silence, and looping a sentence. */
export function cleanTranscript(text: string): string {
  const spoken = text
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter((sentence, i, all) => i === 0 || normalise(sentence) !== normalise(all[i - 1]))
    .join(" ");
  return SILENCE.test(normalise(spoken)) ? "" : spoken;
}
