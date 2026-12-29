/** The four modules, in the order the test is sat and reported. */
export const MODULES = ["Listening", "Reading", "Writing", "Speaking"] as const;
export type Module = (typeof MODULES)[number];

/** The dot colour that marks each module's data. */
export const MODULE_COLOR: Record<Module, string> = {
  Listening: "bg-listening",
  Reading: "bg-reading",
  Writing: "bg-writing",
  Speaking: "bg-speaking",
};

export const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** The published rule: average, then round to the nearest half band, with .25 and .75 rounding up. */
export const overallBand = (bands: number[]) => Math.floor(mean(bands) * 2 + 0.5) / 2;

export const formatBand = (band: number | null) => band?.toFixed(1) ?? "—";

/** Lowest raw mark out of 40 for each band, from the published Academic conversion table. */
const RAW_MARKS = [
  [39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5],
  [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [2, 2], [1, 1],
];

/** Band for a raw score, scaled to a 40-question paper. */
export function rawScoreToBand(score: number, total: number): number {
  const raw = Math.round((score / total) * 40);
  return RAW_MARKS.find(([min]) => raw >= min)?.[1] ?? 0;
}
