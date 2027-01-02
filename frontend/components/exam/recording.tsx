"use client";

import { IconPlayerPauseFilled, IconPlayerPlayFilled } from "@tabler/icons-react";
import { useEffect, useState, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { formatClock } from "@/lib/utils";

/** The listening test's recording. Its waveform fills in, as it plays; press or drag it to move. */
export function Recording({ src, peaks, audio }: { src: string; peaks: number[]; audio: RefObject<HTMLAudioElement | null> }) {
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);
  const [failed, setFailed] = useState(false);

  // `timeupdate` fires four times a second, too coarse for a waveform that should fill smoothly.
  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function follow() {
      if (audio.current) setTime(audio.current.currentTime);
      frame = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, audio]);

  const seek = (to: number) => {
    if (!audio.current) return;
    audio.current.currentTime = Math.max(0, Math.min(length, to));
    setTime(audio.current.currentTime);
  };
  const toggle = () => {
    const player = audio.current;
    if (!player) return;
    if (player.paused) player.play().catch(() => setFailed(Boolean(player.error)));
    else player.pause();
  };
  const readLength = (player: HTMLAudioElement) => Number.isFinite(player.duration) && setLength(player.duration);

  return (
    <div className="rounded-2xl bg-stock p-3 pr-4">
      <audio
        ref={(player) => {
          audio.current = player;
          // The metadata can arrive before React attaches its handlers.
          if (player && player.readyState > 0 && !length) readLength(player);
        }}
        src={src}
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => setFailed(true)}
        onLoadedMetadata={(event) => readLength(event.currentTarget)}
      />
      <div className="flex items-center gap-3 sm:gap-4">
        <Button size="icon" onClick={toggle} aria-label={playing ? "Pause the recording" : "Play the recording"}>
          {playing ? <IconPlayerPauseFilled aria-hidden /> : <IconPlayerPlayFilled aria-hidden className="ml-0.5" />}
        </Button>
        <div className="relative h-12 min-w-0 flex-1 rounded-cell has-focus-visible:outline-2 has-focus-visible:outline-ink">
          <svg aria-hidden viewBox={`0 0 ${peaks.length} 40`} preserveAspectRatio="none" className="absolute size-full">
            {peaks.map((peak, i) => (
              <rect
                key={i}
                x={i + 0.2}
                width={0.6}
                y={20 - peak * 19}
                height={peak * 38}
                className={(i + 0.5) / peaks.length <= time / (length || 1) ? "fill-tone" : "fill-mid"}
              />
            ))}
          </svg>
          <input
            type="range"
            aria-label="Position in the recording"
            aria-valuetext={`${formatClock(time)} of ${formatClock(length)}`}
            min={0}
            max={length || 1}
            step={1}
            value={Math.round(time)}
            onChange={(event) => seek(Number(event.target.value))}
            className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
          />
        </div>
        <span className="shrink-0 text-[15px] tabular-nums">
          {formatClock(time)} / {formatClock(length)}
        </span>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => seek(time - 5)}
          aria-label="Back 5 seconds"
          title="Back 5 seconds"
          className="max-sm:hidden"
        >
          <span aria-hidden className="text-[14px] tabular-nums">
            −5s
          </span>
        </Button>
      </div>
      {failed && (
        <p role="alert" className="mt-3 text-[15px]">
          The recording didn’t load.{" "}
          <button
            type="button"
            className="link font-semibold"
            onClick={() => {
              setFailed(false);
              audio.current?.load();
            }}
          >
            Load it again
          </button>
        </p>
      )}
    </div>
  );
}
