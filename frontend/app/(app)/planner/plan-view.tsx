"use client";

import { useState } from "react";
import Link from "next/link";
import { Mark } from "@/components/mark";
import { ErrorNote, Page, Section } from "@/components/page";
import { ButtonLink } from "@/components/ui/button";
import { scheduledPage, scheduledWeek, type StudyPlan } from "@/lib/plan";
import { question } from "@/lib/question";
import { sentence } from "@/lib/utils";
import { BuildPlan } from "./build-plan";
import { TaskList } from "./task-list";
import { useTicks } from "./use-ticks";

export function PlanView({ plan, onBuilt }: { plan: StudyPlan; onBuilt: (plan: StudyPlan) => void }) {
  const [failed, setFailed] = useState<string | null>(null);
  const { weeks, current, total, completed, toggle } = useTicks(plan);
  const unit = plan.unit === "day" ? "Day" : "Week";
  const allDone = completed === total;
  const mocksIn = (week: number) => plan.mock_schedule.filter((mock) => scheduledWeek(mock, weeks.length) === week);

  return (
    <Page
      title={
        allDone ? `Every ${unit.toLowerCase()} done.` : weeks.length === 1 ? current.focus : `${unit} ${current.number} of ${weeks.length}`
      }
      lead={allDone ? "Make a new plan to get the next set, built on your latest bands." : weeks.length > 1 && current.focus}
      actions={
        <BuildPlan variant={allDone ? "primary" : "secondary"} ticked={completed} onBuilt={onBuilt} onFailed={setFailed}>
          {allDone ? "Make a new plan" : "Start again"}
        </BuildPlan>
      }
    >
      {failed && (
        <div className="mb-8">
          <ErrorNote title="The new plan wasn’t made.">{failed} Your current plan hasn’t changed.</ErrorNote>
        </div>
      )}
      <div className="mb-12">
        {/* One segment a week, filling as its tasks are ticked. */}
        <div aria-hidden className="flex gap-1">
          {weeks.map((week) => (
            <span key={week.number} className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-wash-strong">
              <span
                className="block h-full origin-left rounded-full bg-ink transition-transform duration-300"
                style={{ transform: `scaleX(${week.tasks.length ? week.done / week.tasks.length : 0})` }}
              />
            </span>
          ))}
        </div>
        <p className="mt-3 text-[15px] text-soft tabular-nums">
          {completed} of {total} tasks done
        </p>
      </div>

      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
        <ol aria-label={`${unit}s`}>
          {weeks.map((week) => {
            const complete = week.done === week.tasks.length;
            const isCurrent = week === current && !complete;
            return (
              <li
                key={week.number}
                aria-current={isCurrent ? "step" : undefined}
                className="grid gap-x-8 gap-y-2 border-t py-7 first:border-0 first:pt-0 sm:grid-cols-[92px_minmax(0,1fr)]"
              >
                <div className="flex items-baseline gap-2 sm:flex-col sm:gap-0.5">
                  <p className="text-[16px] leading-7 font-medium">
                    {unit} {week.number}
                  </p>
                  {complete ? (
                    <>
                      <Mark correct className="self-center sm:self-start" />
                      <span className="sr-only">Done</span>
                    </>
                  ) : (
                    <p className="text-[15px] text-soft">{isCurrent ? "Now" : `${week.done} of ${week.tasks.length}`}</p>
                  )}
                </div>
                <div className="min-w-0">
                  {weeks.length > 1 && (
                    <h2 className="mb-1 text-[18px] leading-7 font-semibold tracking-[-0.01em] text-pretty wrap-anywhere">{week.focus}</h2>
                  )}
                  <TaskList tasks={week.tasks} onToggle={toggle} />
                  {mocksIn(week.number).map((mock, i) => (
                    <p key={i} className="mt-3 rounded-cell bg-wash px-4 py-3 text-[15px] leading-relaxed wrap-anywhere text-soft">
                      <Link href={scheduledPage(mock.test_type)} className="link font-medium text-ink">
                        {mock.test_type}
                      </Link>{" "}
                      this week. {sentence(mock.objective)}
                    </p>
                  ))}
                </div>
              </li>
            );
          })}
        </ol>

        <Section title="From your mentor" className="lg:sticky lg:top-10">
          <p className="text-[16px] leading-relaxed wrap-anywhere text-soft">{plan.mentor_advice}</p>
          <ButtonLink
            href="/chat"
            variant="secondary"
            size="sm"
            className="mt-5"
            onClick={() => (question.draft = `My plan’s advice is: “${plan.mentor_advice.trim()}” Where should I start?`)}
          >
            Ask about it
          </ButtonLink>
        </Section>
      </div>
    </Page>
  );
}
