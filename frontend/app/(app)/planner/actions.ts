"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/supabase-server";

export async function setTaskDone(key: string, done: boolean) {
  const { user, supabase } = await requireUser();
  const plan = await supabase.from("study_plans").select("plan_json").single();
  if (plan.error) throw plan.error;

  const { completed_tasks = [], ...rest } = plan.data.plan_json;
  const others = completed_tasks.filter((k: string) => k !== key);
  const { error } = await supabase
    .from("study_plans")
    .update({ plan_json: { ...rest, completed_tasks: done ? [...others, key] : others } })
    .eq("user_id", user.id);
  if (error) throw error;
  // Without this, the Back button would bring back the old ticks.
  refresh();
}

/** Drops the pages the browser kept from before a plan was written. */
export async function forgetOldPlan() {
  await requireUser();
  refresh();
}
