"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Page, Panel, ProgressBar } from "@/components/page";
import { ButtonLink } from "@/components/ui/button";
import { planProgress, type StudyPlan } from "@/lib/plan";
import { cn } from "@/lib/utils";
import { setTaskDone } from "./actions";
import { BuildPlanButton } from "./build-plan-button";

export function PlanView({ plan }: { plan: StudyPlan }) {
  const [doneKeys, setDoneKeys] = useState(plan.completed_tasks);
  const { weeks, current, total, completed } = planProgress({ ...plan, completed_tasks: doneKeys });
  const allDone = completed === total;

  const toggle = async (key: string) => {
    const flip = (keys: string[]) => (keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key]);
    setDoneKeys(flip);
    try {
      await setTaskDone(key, !doneKeys.includes(key));
    } catch {
      setDoneKeys(flip);
      toast.error("That tick didn't save. Try again.");
    }
  };

  return (
    <Page
      title={`${completed} of ${total} tasks done.`}
      lead={
        allDone
          ? "Every week is ticked off. Rebuild the plan to get the next set."
          : `Week ${current.number} of ${weeks.length}: ${current.focus}`
      }
      actions={
        <BuildPlanButton
          variant="secondary"
          confirm={completed ? "Rebuilding replaces this plan and clears your ticks. Rebuild it?" : undefined}
        >
          Rebuild plan
        </BuildPlanButton>
      }
    >
      <div className="grid gap-x-4 gap-y-8 lg:grid-cols-12">
        <ol aria-label="Weekly plan" className="lg:col-span-8">
          {weeks.map((week) => {
            const complete = week.done === week.tasks.length;
            const isCurrent = week === current && !complete;
            return (
              <li
                key={week.number}
                className={cn(
                  "grid gap-x-6 gap-y-2 p-5 sm:grid-cols-[96px_1fr]",
                  isCurrent ? "rounded-2xl bg-panel" : "border-b last:border-0"
                )}
              >
                <div>
                  <p className="text-[15px] font-medium">Week {week.number}</p>
                  <p className={cn("text-sm", complete ? "text-good" : "text-soft")}>
                    {complete ? "Done" : isCurrent ? "This week" : `${week.done} of ${week.tasks.length}`}
                  </p>
                </div>
                <div>
                  <h2 className="text-[17px] font-medium">{week.focus}</h2>
                  <ul className="mt-2">
                    {week.tasks.map((task) => (
                      <li key={task.key}>
                        <label className="-mx-2 flex cursor-pointer gap-3 rounded-md px-2 py-2.5 text-[15px] transition-colors hover:bg-panel-strong has-checked:text-soft">
                          <input
                            type="checkbox"
                            checked={task.done}
                            onChange={() => toggle(task.key)}
                            className="mt-0.5 size-4.5 shrink-0 accent-brand"
                          />
                          {task.label}
                        </label>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            );
          })}
        </ol>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <Panel title="Progress">
            <p className="font-display text-[30px] tabular-nums">{Math.round((completed / total) * 100)}%</p>
            <ProgressBar value={completed / total} className="mt-4" />
          </Panel>

          <Panel title="Mock tests">
            <ul className="mb-4 divide-y">
              {plan.mock_schedule.map((mock, i) => (
                <li key={i} className="grid grid-cols-[72px_1fr] gap-3 py-3 text-[15px] first:pt-0">
                  <span className="font-medium">Week {mock.week}</span>
                  <span>
                    {mock.test_type}
                    <span className="block text-sm text-soft">{mock.objective}</span>
                  </span>
                </li>
              ))}
            </ul>
            <ButtonLink href="/simulator" variant="secondary" size="sm">
              Open the full mock
            </ButtonLink>
          </Panel>

          <Panel title="From your mentor">
            <p className="text-[15px] leading-relaxed">{plan.mentor_advice}</p>
            <Link href="/chat" className="link mt-3 inline-block text-sm">
              Ask a follow-up
            </Link>
          </Panel>
        </aside>
      </div>
    </Page>
  );
}
