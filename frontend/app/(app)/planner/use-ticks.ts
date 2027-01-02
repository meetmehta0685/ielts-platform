"use client";

import { useState } from "react";
import { toast } from "@/components/ui/toasts";
import { planProgress, type StudyPlan } from "@/lib/plan";
import { setTaskDone } from "./actions";

/** A plan's progress, with ticks that show at once and are taken back if they can't be saved. */
export function useTicks(plan: StudyPlan) {
  const [done, setDone] = useState(plan.completed_tasks);

  const toggle = async (key: string) => {
    const flip = (keys: string[]) => (keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key]);
    setDone(flip);
    try {
      await setTaskDone(key, !done.includes(key));
    } catch {
      setDone(flip);
      toast.error("That didn’t save. Check your connection and try again.");
    }
  };

  return { ...planProgress({ ...plan, completed_tasks: done }), toggle };
}
