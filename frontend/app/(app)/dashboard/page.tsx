import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Band, Ruler, RulerNumbers } from "@/components/band";
import { Page, Section } from "@/components/page";
import { ButtonLink } from "@/components/ui/button";
import { formatBand, gapInWords, mean, MODULES, overallBand, type Module } from "@/lib/bands";
import { nextTask, parsePlan, type StudyPlan } from "@/lib/plan";
import { loadRecords } from "@/lib/records";
import { requireUser } from "@/lib/supabase-server";
import { today } from "@/lib/today";
import { daysBetween, formatDate, plural } from "@/lib/utils";
import { BandChart } from "./band-chart";
import { ThisWeek } from "./this-week";

export const metadata: Metadata = { title: "Today" };

const CHART_LENGTH = 12;

/** What to say when the plan's next task is not on one of the four papers, by the page it is on. */
const ELSEWHERE: Record<string, { title: string; action: string }> = {
  "/simulator": { title: "Sit the full mock.", action: "Open the mock" },
  "/records": { title: "Look back first.", action: "Open your results" },
  "/chat": { title: "Ask the mentor.", action: "Open the mentor" },
};

type Standing = { module: Module; count: number; average: number | null };

const gapText = ({ average }: Standing, target: number) =>
  average === null ? "Not tried yet" : average >= target ? "On target" : `${formatBand(target - average)} to go`;

/** The one line this page exists to say: where the learner is, and where they need to be. */
function headline(standings: Standing[], overall: number | null, target: number): { title: string; lead: string } {
  const missing = standings.filter((s) => s.average === null).map((s) => s.module);
  const goal = formatBand(target);
  if (missing.length === standings.length) {
    return { title: `You need ${goal}. Let’s see where you are.`, lead: "Sit any paper and your first band shows up here." };
  }
  if (overall === null) {
    return {
      title: `You need ${goal}.`,
      lead: `Sit ${new Intl.ListFormat("en-GB").format(missing)} once and we can work out your overall band.`,
    };
  }
  if (overall >= target) return { title: "You’re there. Keep it up.", lead: `On your papers so far you’d get the ${goal} you need.` };
  const gap = target - overall;
  return {
    title: `${gapInWords(gap)} to go.`,
    lead: `On your papers so far you’d get ${formatBand(overall)}. You need ${goal}.`,
  };
}

/** What to do now, and the paper whose colour it is said in. */
type Step = { paper: Module; title: string; reason: string; href: string; action: string };

const WARM_UP: Step = {
  paper: "Speaking",
  title: "Just warm up.",
  reason: "A minute of Speaking, out loud. Then leave it there.",
  href: "/speaking?part=1",
  action: "Record a Part 1 answer",
};

/** The plan's next task, so that this page and the plan say the same thing, or else the paper that needs it most. */
function nextStep(plan: StudyPlan | null, focus: Module[], standings: Standing[]): Step {
  // Untried modules count as furthest from the target.
  const weakest = standings.toSorted((a, b) => (a.average ?? -1) - (b.average ?? -1))[0];
  const planned = plan && nextTask(plan);
  const paper = planned?.paper ?? focus[0] ?? weakest.module;
  const step = { paper, title: `Start with ${paper}.`, href: `/${paper.toLowerCase()}`, action: `Practise ${paper}` };
  if (planned)
    return { ...step, ...(!planned.paper && ELSEWHERE[planned.href]), href: planned.href, reason: `Next in your plan: ${planned.label}` };
  if (focus.length) return { ...step, reason: "You asked to focus on it." };
  return { ...step, reason: weakest.count ? "It’s the furthest from your target." : "You haven’t tried it yet." };
}

export default async function TodayPage() {
  const { user, supabase } = await requireUser();
  const [profileResult, planResult, records, date] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("study_plans").select("plan_json").maybeSingle(),
    loadRecords(supabase),
    today(),
  ]);
  const error = profileResult.error ?? planResult.error;
  if (error) throw error;
  const profile = profileResult.data;
  if (!profile) redirect("/complete-profile");

  const target: number = profile.target_band;
  const standings: Standing[] = MODULES.map((module) => {
    const bands = records.filter((r) => r.module === module).map((r) => r.band);
    return { module, count: bands.length, average: bands.length ? Math.round(mean(bands) * 10) / 10 : null };
  });
  const from = Math.max(0, Math.min(4, ...standings.map((s) => Math.floor(s.average ?? 9))));
  const averages = standings.flatMap((s) => s.average ?? []);
  const overall = averages.length === MODULES.length ? overallBand(averages) : null;
  const daysLeft = daysBetween(date, profile.exam_date);
  // From the day before, the page says what the plan says: nothing new, and no long papers.
  const lastDay = daysLeft === 0 || daysLeft === 1;
  const { title, lead } = lastDay
    ? {
        title: daysLeft ? "Your exam is tomorrow." : "Your exam is today.",
        lead: daysLeft
          ? "Nothing new today. One light task, what to have ready, and an early night."
          : "One short answer to warm up your English, then go.",
      }
    : headline(standings, overall, target);
  const plan = parsePlan(planResult.data?.plan_json);
  const step = lastDay ? WARM_UP : nextStep(plan, profile.weak_areas, standings);
  // The mock is the other thing to do, unless it is too late for one or it is what comes next anyway.
  const offersMock = !lastDay && step.href !== "/simulator";

  return (
    <Page title={title} lead={lead} actions={<Countdown examDate={profile.exam_date} today={date} />}>
      {overall !== null && (
        <div className="mb-10 grid items-end gap-x-12 gap-y-6 sm:grid-cols-[auto_minmax(0,1fr)]">
          <Band band={overall} className="text-[112px] sm:text-[136px]" />
          <div className="pb-2 sm:pb-4">
            <Ruler band={overall} target={target} from={from} className="h-12" />
            <div className="mt-2">
              <RulerNumbers from={from} />
            </div>
          </div>
        </div>
      )}

      <section
        aria-labelledby="next"
        data-paper={step.paper}
        className="on-stock mb-12 flex flex-col gap-8 rounded-[4px] p-6 sm:p-9 lg:flex-row lg:items-end lg:justify-between"
      >
        <div>
          <h2 id="next" className="display text-[40px] sm:text-[56px]">
            {step.title}
          </h2>
          <p className="mt-3 max-w-[48ch] text-[17px] text-pretty wrap-anywhere">{step.reason}</p>
        </div>
        <div className="flex gap-2 max-sm:flex-col sm:flex-row-reverse lg:shrink-0">
          <ButtonLink size="lg" href={step.href}>
            {step.action}
          </ButtonLink>
          <ButtonLink size="lg" href={offersMock ? "/simulator" : "/planner"} variant="ghost">
            {offersMock ? "Sit the full mock" : plan ? "See your plan" : "Plan today"}
          </ButtonLink>
        </div>
      </section>

      <section aria-label="Your bands against your target">
        <ul className="border-y">
          {standings.map((standing) => (
            <li key={standing.module} data-paper={standing.module} className="border-b last:border-0">
              <Link
                href={`/${standing.module.toLowerCase()}`}
                className="group grid grid-cols-[1fr_auto] items-center gap-x-8 gap-y-3 py-4 -outline-offset-2 lg:grid-cols-[120px_minmax(0,1fr)_48px_92px]"
              >
                <span className="text-[17px] font-medium underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-ink">
                  {standing.module}
                </span>
                <Ruler band={standing.average} target={target} from={from} className="h-5 max-lg:order-last max-lg:col-span-2" />
                <span className="text-right text-[20px] font-semibold max-lg:hidden">{formatBand(standing.average)}</span>
                <span className="text-right text-[15px] text-soft">
                  <span className="mr-2 text-[18px] font-semibold text-ink lg:hidden">
                    {standing.average !== null && formatBand(standing.average)}
                  </span>
                  {gapText(standing, target)}
                  <span className="sr-only">
                    {standing.count > 0 && `, averaged over ${plural(standing.count, "paper")}`}. Open the {standing.module} paper.
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-16 grid gap-x-14 gap-y-14 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        {plan ? (
          <ThisWeek key={JSON.stringify(plan.weekly_plans)} plan={plan} />
        ) : lastDay ? null : (
          <Section title="Not sure what to do next?">
            <p className="mb-5 max-w-[48ch] text-[16px] leading-relaxed text-soft">
              We can lay out the time to your exam from your target, your hours and your bands so far.
            </p>
            <ButtonLink href="/planner" variant="secondary">
              Make a plan
            </ButtonLink>
          </Section>
        )}
        {records.length > 0 && (
          <Section
            title="Recent papers"
            aside={
              <Link href="/records" className="link">
                {records.length > CHART_LENGTH ? `All ${records.length}` : "All results"}
              </Link>
            }
          >
            <BandChart attempts={records.slice(0, CHART_LENGTH).reverse()} target={target} />
          </Section>
        )}
      </div>
    </Page>
  );
}

function Countdown({ examDate, today }: { examDate: string; today: string }) {
  const days = daysBetween(today, examDate);
  const date = formatDate(examDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  return (
    <p className="text-[15px] leading-normal text-soft lg:text-right">
      <span className="font-semibold text-ink">
        {days > 0 ? plural(days, "day") : days === 0 ? "Your exam is today" : "Your exam date has passed"}
      </span>
      {days > 0 && " to your exam"}
      <br />
      {date}{" "}
      <Link href="/complete-profile" className="link ml-1" aria-label="Change your exam details">
        Change
      </Link>
    </p>
  );
}
