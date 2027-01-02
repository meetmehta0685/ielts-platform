import { useMultibandTrackVolume, type TrackReference } from "@livekit/components-react";
import type { CSSProperties } from "react";

const TICKS = 61;
const MIDDLE = (TICKS - 1) / 2;
const BANDS = 12;

/**
 * Whoever is talking, drawn on the band scale: its ticks rise from the middle with their voice. It shows
 * that the examiner is there, and that the learner is being heard.
 */
export function ExaminerVoice({ track, speaker }: { track?: TrackReference; speaker: "examiner" | "you" }) {
  const bands = useMultibandTrackVolume(track, { bands: BANDS, updateInterval: 50 });
  return (
    <span aria-hidden data-speaker={speaker} className="ruler voice h-16 sm:h-36" style={{ "--ticks": TICKS } as CSSProperties}>
      {Array.from({ length: TICKS }, (_, i) => {
        const out = Math.abs(i - MIDDLE) / MIDDLE;
        const loud = (bands[Math.floor(out * (BANDS - 1))] ?? 0) * (1 - out ** 2);
        const rest = i % 10 === 0 ? 0.22 : i % 5 === 0 ? 0.16 : 0.1;
        return (
          <span
            key={i}
            data-on={loud > 0.12 || undefined}
            style={{ "--i": i, "--h": Math.min(1, rest + loud * (1 - rest)).toFixed(3) } as CSSProperties}
          />
        );
      })}
    </span>
  );
}
