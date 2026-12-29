import type { Metadata } from "next";
import { Page } from "@/components/page";
import { parsePlan } from "@/lib/plan";
import { requireUser } from "@/lib/supabase-server";
import { BuildPlanButton } from "./build-plan-button";
import { PlanView } from "./plan-view";

export const metadata: Metadata = { title: "Study plan" };

export default async function PlannerPage() {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("study_plans").select("plan_json").maybeSingle();
  if (error) throw error;
  const plan = parsePlan(data?.plan_json);

  // The key starts the ticks afresh when the plan is rebuilt.
  if (plan) return <PlanView key={JSON.stringify(plan.weekly_plans)} plan={plan} />;
  return (
    <Page
      title="No study plan yet."
      lead="Build a week-by-week plan from your target band, your exam date and your scores so far. Each week gets a focus and a few tasks to tick off, with mock tests placed before your exam."
      actions={<BuildPlanButton variant="accent">Build my plan</BuildPlanButton>}
    />
  );
}
