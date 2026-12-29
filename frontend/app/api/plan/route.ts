import { completeJson } from "@/lib/ai";
import { ApiError, route } from "@/lib/api";
import { formatBand, mean, MODULES } from "@/lib/bands";
import { generatedPlanSchema } from "@/lib/plan";
import { loadRecords } from "@/lib/records";

export const maxDuration = 120;

const SYSTEM_PROMPT = `You are an expert IELTS teacher writing a week-by-week study plan.
Reply with a JSON object only, in this shape:
{
  "weekly_plans": [{ "focus": "the week's focus", "tasks": ["three or four specific tasks"] }],
  "mock_schedule": [{ "week": number, "test_type": "Full mock test, or one module", "objective": "what to aim for" }],
  "mentor_advice": "a short paragraph on tackling the weakest modules"
}
Weeks are numbered from 1 in list order and stop at the exam date. Give the lowest-scoring modules the most time and
modules already at the target very little. Include a full mock test every few weeks.`;

export const POST = route(async ({ user, supabase }) => {
  const [{ data: profile, error }, records] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    loadRecords(supabase),
  ]);
  if (error) throw error;
  const today = new Date().toISOString().slice(0, 10);
  if (!profile?.exam_date || profile.exam_date < today) {
    throw new ApiError(409, "Your plan needs an upcoming exam date. Change yours from Home first.");
  }

  const recentAverage = (module: string) => {
    const bands = records.filter((r) => r.module === module).slice(0, 5).map((r) => r.band);
    return bands.length ? `Band ${formatBand(mean(bands))}` : "no attempts yet";
  };

  const plan = await completeJson(generatedPlanSchema, [
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "user",
      content: `Today: ${today}
Exam date: ${profile.exam_date}
Target band: ${profile.target_band}
Current band, as they see it: ${profile.current_band ?? "not known"}
Modules they want to focus on: ${profile.weak_areas.join(", ") || "none"}
Study time: ${profile.study_hours_per_day} hours a day

Average of their last five attempts:
${MODULES.map((module) => `${module}: ${recentAverage(module)}`).join("\n")}`,
    },
  ]);

  const { error: saveError } = await supabase
    .from("study_plans")
    .upsert({ user_id: user.id, plan_json: plan }, { onConflict: "user_id" });
  if (saveError) throw saveError;
  return Response.json({ ok: true });
});
