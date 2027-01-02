import { z } from "zod";
import { MODULES, type Module } from "./bands.ts";

/** What the model is asked for. A week's number is its place in the list, starting at 1. */
export const generatedPlanSchema = z.object({
  weekly_plans: z.array(z.object({ focus: z.string(), tasks: z.array(z.string()).min(1) })).min(1),
  mock_schedule: z.array(z.object({ week: z.number().int(), test_type: z.string(), objective: z.string() })),
  mentor_advice: z.string(),
});

const planSchema = generatedPlanSchema.extend({
  completed_tasks: z.array(z.string()).default([]),
  /** What each entry of `weekly_plans` covers. Close to the exam a plan goes day by day. */
  unit: z.enum(["week", "day"]).default("week"),
});
export type StudyPlan = z.infer<typeof planSchema>;

/** With this many days left or fewer, a plan is made by the day. */
export const DAILY_PLAN_DAYS = 7;

/** The saved plan, or null when there is none or it is in a shape this version cannot show. */
export const parsePlan = (json: unknown): StudyPlan | null => planSchema.safeParse(json).data ?? null;

/** The key a ticked task is stored under in `completed_tasks`; both arguments are list indexes. */
const taskKey = (week: number, task: number) => `${week + 1}-${task}`;

/** The page a task is done on, going by its wording; null when it isn't done in the app. */
export function taskPage(task: string): { name: string; href: string } | null {
  const says = (words: RegExp) => words.test(task);
  const part = task.match(/\bpart ([123])\b/i)?.[1];
  if (says(/\bmock\b/i)) return { name: "Full mock", href: "/simulator" };
  if (says(/\bmentor\b/i)) return { name: "Mentor", href: "/chat" };
  if (says(/\b(go back over|go over|review|re-?read|corrections?)\b/i)) return { name: "Results", href: "/records" };
  if (says(/\blistening (paper|test|section)/i)) return { name: "Listening", href: "/listening" };
  if (says(/\breading (paper|test|section)/i)) return { name: "Reading", href: "/reading" };
  if (says(/\btask 1\b/i)) return { name: "Writing Task 1", href: "/writing?task=task1" };
  if (says(/\b(task 2|essay)\b/i)) return { name: "Writing Task 2", href: "/writing?task=task2" };
  if (part) return { name: `Speaking Part ${part}`, href: `/speaking?part=${part}` };
  if (says(/\bspeaking\b/i)) return { name: "Speaking", href: "/speaking" };
  return null;
}

/** Where a scheduled test is sat. The model sometimes sets a single paper in place of the whole mock. */
export function scheduledPage(test: string): string {
  const papers = MODULES.filter((module) => test.toLowerCase().includes(module.toLowerCase()));
  if (papers.length !== 1 || /\bfull\b/i.test(test)) return "/simulator";
  return taskPage(test.replace(/\bmock\b/i, ""))?.href ?? `/${papers[0].toLowerCase()}`;
}

const namesPaper = (text: string, module: Module) =>
  text.toLowerCase().includes(module.toLowerCase()) || Boolean(taskPage(text)?.name.startsWith(module));

type Entry = { focus: string; tasks: string[] };

/** What is wrong with a generated plan, to tell the model. `chosen` are the papers the learner asked to start with. */
export function planFault(weeks: Entry[], weakest: Module[], chosen: Module[] = []): string | null {
  const faults: string[] = [];
  const missing = weakest.filter((module) => !weeks.some(({ focus, tasks }) => [focus, ...tasks].some((text) => namesPaper(text, module))));
  if (missing.length) faults.push(`The plan never practises ${missing.join(" or ")}, where this learner is weakest.`);
  if (chosen.length && !weeks[0].tasks.some((task) => chosen.some((module) => namesPaper(task, module))))
    faults.push(`The first entry has no task on ${chosen.join(" or ")}, which the learner asked to start with.`);
  for (const { focus, tasks } of weeks) {
    const promised = MODULES.find((module) => namesPaper(focus, module) && !tasks.some((task) => namesPaper(task, module)));
    if (promised) faults.push(`The entry "${focus}" has no ${promised} task.`);
  }
  const focuses = weeks.map(({ focus }) => focus.trim().toLowerCase());
  if (new Set(focuses).size < focuses.length)
    faults.push("Several entries have the same focus. Give each one its own, naming the skill it works on.");
  return faults.join(" ") || null;
}

/** Papers have titles, not numbers, so "Listening paper 1" would send the learner looking for one. */
export const withoutPaperNumbers = (text: string) =>
  text.replace(
    /\b((?:listening|reading|writing|speaking|mock) (?:paper|test))s? (?:no\.? ?|number |#)?(?:\d+|one|two|three)\b(?! (?:hours?|minutes?))/gi,
    "$1",
  );

/** The entry with its tasks on the chosen papers first. */
export const chosenFirst = <T extends Entry>(entry: T, chosen: Module[]): T => ({
  ...entry,
  tasks: entry.tasks.toSorted(
    (a, b) => Number(chosen.some((module) => namesPaper(b, module))) - Number(chosen.some((module) => namesPaper(a, module))),
  ),
});

/** The first task still to do in the current week that is done in the app, with the paper it is on, if it is on one. */
export function nextTask(plan: StudyPlan) {
  for (const task of planProgress(plan).current.tasks) {
    const page = task.done ? null : taskPage(task.label);
    if (!page) continue;
    return { ...page, label: task.label, paper: MODULES.find((module) => page.name.startsWith(module)) ?? null };
  }
  return null;
}

/** The week a test falls in. One set for a week the plan doesn't have goes to the nearest it does, or it would never be shown. */
export const scheduledWeek = (test: { week: number }, weeks: number) => Math.min(Math.max(1, test.week), weeks);

/** Each week with its tasks' done state, and the overall count. */
export function planProgress(plan: StudyPlan) {
  const done = new Set(plan.completed_tasks);
  const weeks = plan.weekly_plans.map(({ focus, tasks }, w) => {
    const items = tasks.map((label, t) => ({ label, key: taskKey(w, t), done: done.has(taskKey(w, t)) }));
    return { number: w + 1, focus, tasks: items, done: items.filter((t) => t.done).length };
  });
  const firstUnfinished = weeks.findIndex((week) => week.done < week.tasks.length);
  return {
    weeks,
    /** The first week with a task left, or the last week once everything is done. */
    current: weeks.at(firstUnfinished)!,
    total: weeks.reduce((sum, week) => sum + week.tasks.length, 0),
    completed: weeks.reduce((sum, week) => sum + week.done, 0),
  };
}
