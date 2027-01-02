import { completeJson } from "@/lib/ai";
import { ApiError, route } from "@/lib/api";
import { formatBand, mean, MODULES, type Module } from "@/lib/bands";
import { DAILY_PLAN_DAYS, generatedPlanSchema, chosenFirst, parsePlan, planFault, withoutPaperNumbers } from "@/lib/plan";
import { loadRecords } from "@/lib/records";
import { TESTS } from "@/lib/tests";
import { today } from "@/lib/today";
import { daysBetween } from "@/lib/utils";

export const maxDuration = 120;

/** The model sometimes schedules "One module" without saying which. */
const scheduled = (test: string) => /\bmock\b/i.test(test) || MODULES.some((module) => test.toLowerCase().includes(module.toLowerCase()));

const papers = (module: keyof typeof TESTS, noun: string) =>
  `${TESTS[module].length} (each one ${noun} with ${TESTS[module][0].questions.length} questions)`;

/** How to lay the plan out. In the last days, nobody should be told to sit everything again. */
const layout = (days: number, reviewable: boolean) =>
  days > DAILY_PLAN_DAYS
    ? `Write one entry a week, numbered from 1 in list order, at most ${Math.ceil(days / 7)}, stopping at the exam date. Give each week three
or four tasks. Give the lowest-scoring modules the most time and modules already at the target very little. Include a full mock
test every few weeks.`
    : `The exam is ${days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`}. Each entry is one day, not a week: write exactly ${Math.max(1, days)}, starting today and not
counting the day of the exam. Keep days light, with two or three short tasks${reviewable ? ", and go over known mistakes before new material" : ""}.
${days >= 4 ? "At most one full mock, in the first two days." : "No full mock."} The last entry is the day before the exam and has exactly three tasks: one light thing to do
in the app, such as recording a Speaking Part 1 answer${reviewable ? " or going back over corrections" : ""}, never two papers; then having ready the
passport or ID used to book and the route to the test centre; then stopping early and sleeping well. These last two are allowed
although they are not done in the app. Leave mock_schedule empty. The advice should
be calm and about the day itself.`;

/** What there is to go back over. Without this the model sends learners to corrections they don't have. */
const reviewRule = (marked: string[]) =>
  marked.length
    ? `Going back over marked work is only possible for ${marked.join(", ")}: nothing else has been marked yet.`
    : `Nothing has been marked yet, so there are no results, corrections, mistakes or past answers to go back over. Never mention
reviewing them, in a focus, a task or the advice.`;

const systemPrompt = (days: number, marked: string[]) => `You are an expert IELTS teacher writing a study plan.
Reply with a JSON object only, in this shape:
{
  "weekly_plans": [{ "focus": "the focus of this entry", "tasks": ["specific tasks"] }],
  "mock_schedule": [{ "week": number, "test_type": "'Full mock test', or the paper to sit, such as 'Listening paper'", "objective": "what to aim for" }],
  "mentor_advice": "a short paragraph of advice"
}
${layout(days, marked.length > 0)}

The learner practises in an app that has only this, and can repeat any of it:
- Listening papers: ${papers("listening", "short recording")}
- Reading papers: ${papers("reading", "passage")}
- Writing: Task 1 and Task 2, two printed questions each, or any question the learner pastes in. Marked with corrections.
- Speaking: Parts 1, 2 and 3, one question each, recorded and marked.
- Full mock test: one Listening, one Reading, one Task 2 essay and a live interview, about two and a half hours.
- A mentor to ask questions in writing. It cannot be sent recordings, essays or files.
Every task must be something they can do there, or with pen and paper (such as learning words or planning an essay). Recordings
are not kept, so nobody can listen back to an answer. ${reviewRule(marked)} Name the paper it uses, for example "Sit a Reading paper" or "Record a Speaking Part 2 answer". Papers are sat, never numbered.
The first entry begins with the modules they want to focus on, if they named any. A focus that names a module has a task on it. Never ask for 40-question tests, other websites, books or apps. Keep each
task to one sentence under 15 words, each focus 2 to 6 words naming a skill and never used twice and the advice under 60 words. Speak to the learner as "you", in British spelling.`;

export const POST = route(async ({ user, supabase }) => {
  const [{ data: profile, error }, records] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    loadRecords(supabase),
  ]);
  if (error) throw error;
  const date = await today();
  if (!profile || profile.exam_date < date) {
    throw new ApiError(409, "Your plan needs an upcoming exam date. Change yours from Today first.");
  }

  const average = (module: Module) => {
    const bands = records
      .filter((r) => r.module === module)
      .slice(0, 5)
      .map((r) => r.band);
    return bands.length ? mean(bands) : null;
  };
  const recentAverage = (module: Module) => {
    const band = average(module);
    return band === null ? "no attempts yet" : `Band ${formatBand(band)}`;
  };
  // The two papers furthest below the target. A plan that leaves them out is no plan.
  const weakest = MODULES.filter((module) => (average(module) ?? profile.target_band) < profile.target_band)
    .sort((a, b) => average(a)! - average(b)!)
    .slice(0, 2);

  const chosen: Module[] = profile.weak_areas;
  const days = daysBetween(date, profile.exam_date);
  const daily = days <= DAILY_PLAN_DAYS;
  const generated = await completeJson(
    generatedPlanSchema,
    [
      {
        role: "system",
        content: systemPrompt(
          days,
          MODULES.filter((module) => records.some((r) => r.module === module)),
        ),
      },
      {
        role: "user",
        content: `Today: ${date}
Exam date: ${profile.exam_date}
Target band: ${profile.target_band}
Current band, as they see it: ${profile.current_band ?? "not known"}
Modules they want to focus on: ${chosen.join(", ") || "none"}
Study time: ${profile.study_hours_per_day} hours a day

Average of their last five attempts:
${MODULES.map((module) => `${module}: ${recentAverage(module)}`).join("\n")}${weakest.length ? `\nWeakest: ${weakest.join(", ")}` : ""}`,
      },
    ],
    100_000,
    // In the last days the plan winds down instead of covering everything.
    ({ weekly_plans }) => (days <= 1 ? null : planFault(weekly_plans, daily ? [] : weakest, chosen)),
  );

  const entries = generated.weekly_plans.slice(0, Math.max(1, daily ? days : Math.ceil(days / 7)));
  // Recordings are not kept and nothing can be sent to the mentor, whatever the model thinks.
  for (const entry of entries) {
    const possible = entry.tasks.filter(
      (task) => !/listen(ing)? back|your recordings?\b|\b(send|submit|upload|share)\b.*\bmentor\b/i.test(task),
    );
    if (possible.length) entry.tasks = possible;
    entry.tasks = entry.tasks.map(withoutPaperNumbers);
    entry.focus = withoutPaperNumbers(entry.focus);
  }
  // The model likes to fill the last day. It gets one light task, then the two about being ready and sleeping.
  const eve = entries.at(-1)!;
  if (daily && eve.tasks.length > 3) eve.tasks = [eve.tasks[0], ...eve.tasks.slice(-2)];

  if (entries.length > 1) entries[0] = chosenFirst(entries[0], chosen);

  const plan = {
    weekly_plans: entries,
    mock_schedule: daily
      ? []
      : generated.mock_schedule
          .filter(({ test_type }) => scheduled(test_type))
          .map((test) => ({ ...test, test_type: withoutPaperNumbers(test.test_type) })),
    mentor_advice: generated.mentor_advice,
    unit: daily ? "day" : "week",
  };
  const { error: saveError } = await supabase.from("study_plans").upsert({ user_id: user.id, plan_json: plan }, { onConflict: "user_id" });
  if (saveError) throw saveError;
  return Response.json(parsePlan(plan));
});
