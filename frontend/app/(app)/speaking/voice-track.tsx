"use client";

import { useEffect, useRef } from "react";

const MARKS = 60;

/**
 * The answer as it is spoken: a mark for each slice of the time allowed. The newest moves with
 * the learner's voice, then settles at how loud they were. It shows both that the microphone hears them and how much time has gone.
 */
export function VoiceTrack({ seconds, active, level }: { seconds: number; active: boolean; level: () => number }) {
  const track = useRef<HTMLDivElement>(null);

  // Written straight to the elements: this changes on every frame of a two-minute answer.
  useEffect(() => {
    if (!active) return;
    const marks = [...track.current!.children] as HTMLElement[];
    for (const mark of marks) mark.removeAttribute("style");
    const started = performance.now();
    const ink = (at: number, loudness: number) => {
      marks[at].style.cssText = `scale: 1 ${0.1 + loudness * 0.9}; background: var(--tone)`;
    };
    let current = 0;
    let sum = 0;
    let count = 0;
    let shown = 0;
    let frame = requestAnimationFrame(function draw(now) {
      // The first frame can carry a time from just before the recording began.
      const at = Math.max(0, Math.min(MARKS - 1, Math.floor(((now - started) / (seconds * 1000)) * MARKS)));
      if (at !== current) {
        ink(current, Math.sqrt(sum / count));
        current = at;
        sum = count = 0;
      }
      const loudness = level();
      sum += loudness ** 2;
      count += 1;
      // Up at once, down gently, as a needle falls.
      shown = Math.max(loudness, shown - 0.04);
      ink(at, shown);
      frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  }, [active, seconds, level]);

  return (
    <div ref={track} aria-hidden className="flex h-10 items-center gap-[2px] xl:h-16 sm:gap-[3px]">
      {Array.from({ length: MARKS }, (_, i) => (
        <span key={i} className="h-full min-w-0 flex-1 scale-y-10 rounded-full bg-tick" />
      ))}
    </div>
  );
}
