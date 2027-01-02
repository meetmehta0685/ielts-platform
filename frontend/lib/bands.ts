/** The four modules, in the order the test is sat and reported. */
export const MODULES = ["Listening", "Reading", "Writing", "Speaking"] as const;
export type Module = (typeof MODULES)[number];

export const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** The published rule: average, then round to the nearest half band, with .25 and .75 rounding up. */
export const overallBand = (bands: number[]) => Math.floor(mean(bands) * 2 + 0.5) / 2;

const WHOLE = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
/** A difference between two bands, to start a sentence with. */
export const gapInWords = (gap: number) =>
  gap === 0.5
    ? "Half a band"
    : Number.isInteger(gap)
      ? `${WHOLE[gap]} band${gap === 1 ? "" : "s"}`
      : gap % 1 === 0.5
        ? `${WHOLE[Math.floor(gap)]} and a half bands`
        : `${gap.toFixed(1)} bands`;

export const formatBand = (band: number | null) => band?.toFixed(1) ?? "—";

/** Each band's lowest raw mark out of 40, from the published Listening and Academic Reading conversion tables. */
const RAW_MARKS = [
  { band: 9, listening: 39, reading: 39 },
  { band: 8.5, listening: 37, reading: 37 },
  { band: 8, listening: 35, reading: 35 },
  { band: 7.5, listening: 32, reading: 33 },
  { band: 7, listening: 30, reading: 30 },
  { band: 6.5, listening: 26, reading: 27 },
  { band: 6, listening: 23, reading: 23 },
  { band: 5.5, listening: 18, reading: 19 },
  { band: 5, listening: 16, reading: 15 },
  { band: 4.5, listening: 13, reading: 13 },
  { band: 4, listening: 11, reading: 10 },
  { band: 3.5, listening: 8, reading: 8 },
  { band: 3, listening: 6, reading: 6 },
  { band: 2.5, listening: 4, reading: 4 },
  { band: 2, listening: 2, reading: 2 },
  { band: 1, listening: 1, reading: 1 },
];

/** Band for a raw score, scaled to a 40-question paper. */
export function rawScoreToBand(module: "listening" | "reading", score: number, total: number): number {
  const raw = Math.round((score / total) * 40);
  return RAW_MARKS.find((row) => raw >= row[module])?.band ?? 0;
}
