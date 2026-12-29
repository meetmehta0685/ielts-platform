import { z } from "zod";

/** What the model is asked for. A week's number is its place in the list, starting at 1. */
export const generatedPlanSchema = z.object({
  weekly_plans: z.array(z.object({ focus: z.string(), tasks: z.array(z.string()).min(1) })).min(1),
  mock_schedule: z.array(z.object({ week: z.number().int(), test_type: z.string(), objective: z.string() })),
  mentor_advice: z.string(),
});

const planSchema = generatedPlanSchema.extend({ completed_tasks: z.array(z.string()).default([]) });
export type StudyPlan = z.infer<typeof planSchema>;

/** The saved plan, or null when there is none or it is in a shape this version cannot show. */
export const parsePlan = (json: unknown): StudyPlan | null => planSchema.safeParse(json).data ?? null;

/** The key a ticked task is stored under in `completed_tasks`; both arguments are list indexes. */
export const taskKey = (week: number, task: number) => `${week + 1}-${task}`;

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
