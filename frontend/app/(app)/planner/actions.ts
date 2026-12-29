"use server";

import { requireUser } from "@/lib/supabase-server";

export async function saveCompletedTasks(completedTasks: string[]) {
  const { user, supabase } = await requireUser();
  const plan = await supabase.from("study_plans").select("plan_json").single();
  if (plan.error) throw plan.error;
  const { error } = await supabase
    .from("study_plans")
    .update({ plan_json: { ...plan.data.plan_json, completed_tasks: completedTasks.map(String) } })
    .eq("user_id", user.id);
  if (error) throw error;
}
