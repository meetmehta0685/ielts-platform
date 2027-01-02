"use client";

import Link from "next/link";
import { useState } from "react";
import { Mark } from "@/components/mark";
import { Section } from "@/components/page";
import { scheduledWeek, type StudyPlan } from "@/lib/plan";
import { TaskList } from "../planner/task-list";
import { useTicks } from "../planner/use-ticks";

/** The plan's current week, or day, to tick off without leaving the page. */
export function ThisWeek({ plan }: { plan: StudyPlan }) {
  const { weeks, current, toggle } = useTicks(plan);
  // The week stays put while its last task is ticked, so the tick can be seen and taken back.
  const [number] = useState(current.number);
  const week = weeks[number - 1];
  const finished = week.done === week.tasks.length;
  const unit = plan.unit === "day" ? "Day" : "Week";
  const mock = plan.mock_schedule
    .map((test) => ({ ...test, week: scheduledWeek(test, weeks.length) }))
    .sort((a, b) => a.week - b.week)
    .find((test) => test.week >= number);

  return (
    <Section
      title={weeks.length === 1 ? "Your plan" : `${unit} ${number} of ${weeks.length}`}
      aside={
        <Link href="/planner" className="link">
          Whole plan
        </Link>
      }
    >
      <div className="mb-2 flex items-start justify-between gap-3">
        <h3 className="text-[16px] leading-snug text-soft text-pretty wrap-anywhere">{week.focus}</h3>
        {finished && <Mark correct />}
      </div>
      <TaskList tasks={week.tasks} onToggle={toggle} />
      <p aria-live="polite" className="mt-3 text-[15px] text-soft wrap-anywhere">
        {finished ? `${unit} done.` : mock && `Coming up ${mock.week === number ? "this week" : `in week ${mock.week}`}: ${mock.test_type}`}
      </p>
    </Section>
  );
}
