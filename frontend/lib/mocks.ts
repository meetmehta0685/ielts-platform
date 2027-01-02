import { MODULES, overallBand } from "./bands.ts";
import type { AttemptRecord } from "./records";

export type Mock = { overall: number; bands: number[]; date: string; href: string };

/** One sitting, rests included. A mock can be carried on with for this long. */
export const LONGEST_HOURS = 8;

/** The address of a mock's report, which names its saved papers. Each is given in exam order, or null if unmarked. */
export const reportPath = (ids: (string | null)[]) =>
  `/simulator/report?${new URLSearchParams(ids.flatMap((id, i) => (id ? [[MODULES[i].toLowerCase(), id]] : [])))}`;

/**
 * The full mocks among the learner's records, newest first as the records are. Only a mock ends in the full
 * interview, so each one is that interview and the three papers handed in just before it, in exam order.
 */
export function findMocks(records: AttemptRecord[]): Mock[] {
  return records.flatMap((interview, i) => {
    if (interview.title !== "Full speaking interview") return [];
    const papers = records.slice(i, i + MODULES.length).reverse();
    const inOrder = papers.length === MODULES.length && papers.every((paper, n) => paper.module === MODULES[n]);
    const hours = (Date.parse(interview.date) - Date.parse(papers[0].date)) / 3_600_000;
    if (!inOrder || hours > LONGEST_HOURS) return [];
    const bands = papers.map((paper) => paper.band);
    return { overall: overallBand(bands), bands, date: interview.date, href: reportPath(papers.map((paper) => paper.href.split("/")[2])) };
  });
}
