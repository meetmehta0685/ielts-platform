import type { Metadata } from "next";
import { parsePlan } from "@/lib/plan";
import { requireUser } from "@/lib/supabase-server";
import { today } from "@/lib/today";
import { daysBetween } from "@/lib/utils";
import { Planner } from "./planner";

export const metadata: Metadata = { title: "Plan" };

export default async function PlannerPage() {
  const { user, supabase } = await requireUser();
  const [saved, profile, date] = await Promise.all([
    supabase.from("study_plans").select("plan_json").maybeSingle(),
    supabase.from("profiles").select("exam_date").eq("id", user.id).maybeSingle(),
    today(),
  ]);
  const error = saved.error ?? profile.error;
  if (error) throw error;
  return <Planner saved={parsePlan(saved.data?.plan_json)} daysLeft={profile.data && daysBetween(date, profile.data.exam_date)} />;
}
