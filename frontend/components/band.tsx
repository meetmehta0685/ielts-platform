"use client";

import { useId, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { Slider, SliderControl, SliderThumb, SliderTrack } from "@ui-sdk/react/slider";
import { formatBand } from "@/lib/bands";
import { cn } from "@/lib/utils";
import { Dot } from "./dot";

const TOP = 9;
/** How far a finger moves, in px, before it is dragging. */
const SLOP = 8;
const css = (vars: Record<string, string | number>) => vars as CSSProperties;
/** The half band under a pointer on the scale. */
const bandAt = (event: PointerEvent | MouseEvent, from: number) => {
  const { left, width } = event.currentTarget.getBoundingClientRect();
  const at = from + ((event.clientX - left) / width) * (TOP - from);
  return Math.max(from, Math.min(TOP, Math.round(at * 2) / 2));
};
const percent = (band: number, from: number) => `${((band - from) / (TOP - from)) * 100}%`;

/** A band as a figure. It arrives a character at a time; `delay` holds it back, in ms. */
export function Band({ band, delay = 0, className }: { band: number; delay?: number; className?: string }) {
  const text = formatBand(band);
  return (
    <span key={text} role="img" aria-label={`Band ${text}`} className={cn("figure title inline-block leading-none", className)}>
      {[...text].map((character, i) => (
        <span key={i} style={css({ "--d": `${delay + i * 60}ms` })}>
          {character}
        </span>
      ))}
    </span>
  );
}

/**
 * The band scale, a tick for every tenth. Ticks are inked up to the band and swell where it falls; the
 * target's tick is the accent colour. Decorative: say the band in words nearby.
 * It draws itself on arrival, unless it is `blank`, waiting for a band, or `inked` over a blank one already there.
 */
export function Ruler({
  band,
  target,
  from = 4,
  arrival,
  className,
}: {
  band: number | null;
  target?: number;
  from?: number;
  arrival?: "blank" | "inked";
  className?: string;
}) {
  return (
    <span aria-hidden className={cn("ruler", arrival, className)} style={css({ "--ticks": (TOP - from) * 10 + 1 })}>
      {Array.from({ length: (TOP - from) * 10 + 1 }, (_, i) => {
        const at = from + i / 10;
        const base = i % 10 === 0 ? 0.56 : i % 5 === 0 ? 0.42 : 0.26;
        const swell = band === null ? 0 : Math.exp(-(((at - band) / 0.22) ** 2));
        const isTarget = target !== undefined && Math.abs(at - target) < 0.01;
        return (
          <span
            key={i}
            data-on={(band !== null && at <= band + 0.01) || undefined}
            data-target={isTarget || undefined}
            style={css({
              "--i": i,
              "--base": base,
              "--h": Math.max(isTarget ? 0.8 : 0, base + swell * (1 - base)).toFixed(3),
            })}
          />
        );
      })}
    </span>
  );
}

/** The whole bands, set under a ruler. */
export function RulerNumbers({ from = 4, current }: { from?: number; current?: number | null }) {
  return (
    <span aria-hidden className="relative block h-5 text-[13px] text-soft tabular-nums">
      {Array.from({ length: TOP - from + 1 }, (_, i) => from + i).map((band) => (
        <span
          key={band}
          data-current={band === current || undefined}
          className="absolute -translate-x-1/2 transition-colors data-current:font-semibold data-current:text-ink"
          style={{ left: percent(band, from) }}
        >
          {band}
        </span>
      ))}
    </span>
  );
}

/** A form field that takes one band, chosen on the scale. `unsure` adds a way to leave it open. */
export function BandPicker({
  name,
  label,
  defaultValue,
  unsure,
}: {
  name: string;
  label: string;
  defaultValue: number | null;
  unsure?: string;
}) {
  const [band, setBand] = useState(defaultValue);
  const from = 4;
  return (
    <div role="radiogroup" aria-label={label}>
      <div className="flex items-center gap-6 max-sm:flex-col-reverse max-sm:items-stretch max-sm:gap-4">
        <div className="relative min-w-0 flex-1 px-2">
          <Ruler band={band} from={from} className="h-9" />
          <div className="mt-2">
            <RulerNumbers from={from} current={band} />
          </div>
          {/* Dragged like the sliders; the radio buttons underneath still do the clicks and the keyboard. */}
          <div
            className="absolute inset-x-2 -inset-y-1 cursor-grab touch-pan-y active:cursor-grabbing"
            onPointerMove={(event) => {
              if (!(event.buttons & 1)) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              setBand(bandAt(event, from));
            }}
            onPointerUp={(event) => {
              // After a drag the arrow keys carry on from where it ended. A click sees to that itself.
              if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
              event.currentTarget.querySelector<HTMLInputElement>("input:checked")?.focus({ preventScroll: true });
            }}
          >
            {Array.from({ length: 11 }, (_, i) => from + i / 2).map((option) => (
              <input
                key={option}
                type="radio"
                name={name}
                value={option}
                checked={option === band}
                onChange={() => setBand(option)}
                aria-label={`Band ${formatBand(option)}`}
                className="absolute inset-y-0 w-[10%] -translate-x-1/2 cursor-[inherit] appearance-none rounded-lg"
                style={{ left: percent(option, from) }}
              />
            ))}
          </div>
        </div>
        <output className="title w-[2.1em] text-[34px] sm:text-right">{band === null ? "–" : formatBand(band)}</output>
      </div>
      {unsure && (
        <label className="relative mt-3 inline-flex h-11 items-center gap-3 rounded-cell text-[16px]">
          <input type="radio" name={name} value="" checked={band === null} onChange={() => setBand(null)} className="dot-input" />
          <Dot />
          {unsure}
        </label>
      )}
    </div>
  );
}

/**
 * The scale to drag along. The swell follows the pointer, a half band at a time. The library takes a finger's first
 * touch as a choice, which would stop the page scrolling from here, so touch is handled in this file instead: a tap or
 * a sideways drag moves the band, and an up or down swipe scrolls as usual.
 */
export function BandSlider({
  label,
  value,
  onChange,
  target,
  from = 0,
  className,
}: {
  label: string;
  value: number;
  onChange: (band: number) => void;
  target?: number;
  from?: number;
  className?: string;
}) {
  const id = useId();
  const touch = useRef<{ x: number; y: number; dragging: boolean } | null>(null);
  return (
    <Slider value={value} onValueChange={(next) => onChange(next as number)} min={from} max={TOP} step={0.5} id={id}>
      <div
        className="touch-pan-y"
        onPointerDownCapture={(event) => {
          if (event.pointerType !== "touch") return;
          event.stopPropagation();
          touch.current = {
            x: event.clientX,
            y: event.clientY,
            dragging: false,
          };
        }}
        onPointerMove={(event) => {
          const start = touch.current;
          if (!start) return;
          const across = Math.abs(event.clientX - start.x);
          if (!start.dragging && (across < SLOP || across < Math.abs(event.clientY - start.y))) return;
          start.dragging = true;
          onChange(bandAt(event, from));
        }}
        onPointerUp={(event) => {
          if (touch.current && !touch.current.dragging) onChange(bandAt(event, from));
          touch.current = null;
        }}
        onPointerCancel={() => (touch.current = null)}
      >
        <SliderControl className="relative flex cursor-grab touch-pan-y! items-center rounded-cell py-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-ink data-dragging:cursor-grabbing">
          <Ruler band={value} target={target} from={from} className={className} />
          {/* The library sets `position: relative` inline, which would leave the track no size to measure a press on. */}
          <SliderTrack className="absolute! inset-0">
            <SliderThumb aria-label={label} className="top-1/2 size-8 opacity-0" />
          </SliderTrack>
        </SliderControl>
      </div>
    </Slider>
  );
}
