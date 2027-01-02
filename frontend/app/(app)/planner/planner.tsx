"use client";

import { useState } from "react";
import { ErrorNote, Page } from "@/components/page";
import { DAILY_PLAN_DAYS, type StudyPlan } from "@/lib/plan";
import { BuildPlan } from "./build-plan";
import { PlanView } from "./plan-view";

function invitation(daysLeft: number | null) {
  if (daysLeft === 0) {
    return {
      title: "Your exam is today.",
      lead: "A short list: one thing to warm up with, and what to take with you.",
      action: "Plan this morning",
    };
  }
  if (daysLeft === 1) {
    return {
      title: "Your exam is tomorrow.",
      lead: "Nothing new today. One light task, what to have ready, and an early night.",
      action: "Plan today",
    };
  }
  if (daysLeft !== null && daysLeft > 0 && daysLeft <= DAILY_PLAN_DAYS) {
    return {
      title: `A plan for your last ${daysLeft} days.`,
      lead: "Day by day, built from your target and your bands so far. Light tasks, easing off before the exam.",
      action: "Make my plan",
    };
  }
  return {
    title: "A plan for the weeks you have.",
    lead: "Built from your target, your exam date, your hours and your bands so far. Each week gets one focus and a few tasks, with mocks before the day.",
    action: "Make my plan",
  };
}

/** The saved plan, or the way to make one. A plan built here is shown from the answer itself, not from a refresh. */
export function Planner({ saved, daysLeft }: { saved: StudyPlan | null; daysLeft: number | null }) {
  const [built, setBuilt] = useState<StudyPlan>();
  const [failed, setFailed] = useState<string | null>(null);
  const plan = built ?? saved;

  // The key starts the ticks afresh when the plan is rebuilt.
  if (plan) return <PlanView key={JSON.stringify(plan.weekly_plans)} plan={plan} onBuilt={setBuilt} />;
  const { title, lead, action } = invitation(daysLeft);
  return (
    <Page title={title} lead={lead}>
      <BuildPlan onBuilt={setBuilt} onFailed={setFailed}>
        {action}
      </BuildPlan>
      {failed && (
        <div className="mt-5 max-w-[480px]">
          <ErrorNote title="Your plan wasn’t made.">{failed}</ErrorNote>
        </div>
      )}
    </Page>
  );
}
