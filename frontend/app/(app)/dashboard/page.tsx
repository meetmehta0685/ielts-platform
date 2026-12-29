import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Square, SquareCheck } from "lucide-react";
import { ModuleName, Page, Panel } from "@/components/page";
import { ButtonLink } from "@/components/ui/button";
import { formatBand, mean, MODULE_COLOR, MODULES, type Module } from "@/lib/bands";
import { parsePlan, planProgress, type StudyPlan } from "@/lib/plan";
import { loadRecords, type AttemptRecord } from "@/lib/records";
import { displayName, requireUser } from "@/lib/supabase-server";
import { today } from "@/lib/today";
import { cn, formatDate, plural } from "@/lib/utils";
import { BandTrend } from "./band-trend";

export const metadata: Metadata = { title: "Home" };

const DAY = 86_400_000;
const TREND_LENGTH = 12;

function countdown(examDate: string, today: string) {
  const days = (Date.parse(examDate) - Date.parse(today)) / DAY;
  if (days < 0) return "your exam date has passed";
  if (days === 0) return "your exam is today";
  if (days === 1) return "your exam is tomorrow";
  return `${days} days to your exam`;
}

type ModuleAverage = { module: Module; count: number; average: number | null };

export default async function DashboardPage() {
  const { user, supabase } = await requireUser();
  const [profileResult, planResult, records] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("study_plans").select("plan_json").maybeSingle(),
    loadRecords(supabase),
  ]);
  const error = profileResult.error ?? planResult.error;
  if (error) throw error;
  const profile = profileResult.data;
  if (!profile) redirect("/complete-profile");

  const target: number = profile.target_band;
  const focus: Module[] = profile.weak_areas;
  const averages: ModuleAverage[] = MODULES.map((module) => {
    const bands = records.filter((r) => r.module === module).map((r) => r.band);
    return { module, count: bands.length, average: bands.length ? Math.round(mean(bands) * 10) / 10 : null };
  });
  // Untried modules count as furthest from the target.
  const weakestFirst = averages.toSorted((a, b) => (a.average ?? -1) - (b.average ?? -1));
  const next = focus[0] ?? weakestFirst[0].module;

  return (
    <Page
      title={`${displayName(user).split(" ")[0]}, ${countdown(profile.exam_date, await today())}.`}
      lead={
        <>
          Aiming for Band {formatBand(target)} on{" "}
          {formatDate(profile.exam_date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}, studying{" "}
          {plural(profile.study_hours_per_day, "hour")} a day.{" "}
          <Link href="/complete-profile" className="link">
            Change
          </Link>
        </>
      }
      actions={
        <>
          <ButtonLink href={`/${next.toLowerCase()}`} variant="accent">
            Practise {next}
          </ButtonLink>
          <ButtonLink href="/simulator" variant="secondary">
            Sit the full mock
          </ButtonLink>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-border shadow-tile lg:col-span-12 lg:grid-cols-4">
          {averages.map(({ module, count, average }) => (
            <li key={module}>
              <Link
                href={`/${module.toLowerCase()}`}
                className="flex h-full flex-col bg-sheet p-5 transition-colors hover:bg-panel focus-visible:-outline-offset-2 sm:p-6"
              >
                <span className="font-medium">
                  <ModuleName module={module} />
                </span>
                <span className="mt-6 font-display text-[36px] tabular-nums">{formatBand(average)}</span>
                <span className="mt-1.5 text-sm text-soft">
                  {count ? `Average of ${plural(count, "attempt")}` : "Not tried yet"}
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <Panel
          title="Band per marked attempt"
          aside={records.length > TREND_LENGTH && `Latest ${TREND_LENGTH} of ${records.length}`}
          className="lg:col-span-8"
        >
          {records.length ? (
            <BandTrend attempts={records.slice(0, TREND_LENGTH).reverse()} target={target} />
          ) : (
            <p className="max-w-[46ch] text-[15px] text-soft">
              Each essay, spoken answer and test you finish lands here as a point, against your target.
            </p>
          )}
        </Panel>
        <PlanPanel plan={parsePlan(planResult.data?.plan_json)} />
        <RecentPanel records={records} />
        <TargetPanel averages={weakestFirst} target={target} />
      </div>
    </Page>
  );
}

function PlanPanel({ plan }: { plan: StudyPlan | null }) {
  if (!plan) {
    return (
      <Panel title="This week's plan" className="lg:col-span-4">
        <p className="mb-4 text-[15px] text-soft">
          No study plan yet. Build one from your target band, exam date and scores so far.
        </p>
        <ButtonLink href="/planner" variant="secondary" size="sm">
          Build my plan
        </ButtonLink>
      </Panel>
    );
  }

  const { current, weeks } = planProgress(plan);
  const mock = plan.mock_schedule.find((m) => m.week >= current.number);
  return (
    <Panel title="This week's plan" aside={`Week ${current.number} of ${weeks.length}`} className="lg:col-span-4">
      <p className="text-[15px] font-medium">{current.focus}</p>
      <ul className="mt-3 flex flex-col gap-2.5">
        {current.tasks.map((task) => (
          <li key={task.key} className={cn("flex gap-2.5 text-sm", task.done && "text-soft")}>
            {task.done ? (
              <SquareCheck aria-label="Done" className="size-4.5 shrink-0 text-brand" />
            ) : (
              <Square aria-label="To do" className="size-4.5 shrink-0 text-line-strong" />
            )}
            {task.label}
          </li>
        ))}
      </ul>
      {mock && (
        <p className="mt-4 border-t pt-3 text-sm text-soft">
          Next mock, week {mock.week}: <span className="text-ink">{mock.test_type}</span>
        </p>
      )}
      <Link href="/planner" className="link mt-3 inline-block text-sm">
        Open plan
      </Link>
    </Panel>
  );
}

function RecentPanel({ records }: { records: AttemptRecord[] }) {
  return (
    <Panel
      title="Recent results"
      aside={
        records.length > 0 && (
          <Link href="/records" className="link">
            View all {records.length}
          </Link>
        )
      }
      className="lg:col-span-6"
    >
      {records.length ? (
        <ul className="-mx-2">
          {records.slice(0, 5).map((record) => (
            <li key={record.href}>
              <Link
                href={record.href}
                className="flex items-center justify-between gap-4 rounded-md px-2 py-2.5 transition-colors hover:bg-panel-strong"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[15px]">{record.title}</span>
                  <span className="text-sm text-soft">
                    <ModuleName module={record.module} /> · {formatDate(record.date)}
                  </span>
                </span>
                <span className="text-[17px] tabular-nums">{formatBand(record.band)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[15px] text-soft">No attempts yet. They will be listed here, newest first.</p>
      )}
    </Panel>
  );
}

function TargetPanel({ averages, target }: { averages: ModuleAverage[]; target: number }) {
  const width = (band: number) => `${(band / 9) * 100}%`;
  return (
    <Panel title={`Distance to Band ${formatBand(target)}`} aside="Weakest first" className="lg:col-span-6">
      <ul className="flex flex-col">
        {averages.map(({ module, average }) => (
          <li key={module} className="grid h-11 grid-cols-[80px_1fr_88px] items-center gap-4 text-[15px]">
            {module}
            <span aria-hidden className="relative h-2 rounded-full bg-panel-strong">
              {average !== null && (
                <span
                  className={cn("absolute inset-y-0 rounded-full", MODULE_COLOR[module])}
                  style={{ width: width(average) }}
                />
              )}
              <span className="absolute -inset-y-1 w-px bg-ink" style={{ left: width(target) }} />
            </span>
            <span className="text-right text-sm text-soft tabular-nums">
              {average === null
                ? "No attempts"
                : average >= target
                  ? "At target"
                  : `${formatBand(target - average)} to go`}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
