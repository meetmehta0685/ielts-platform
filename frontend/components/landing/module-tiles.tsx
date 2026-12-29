import type { ReactNode } from "react";
import { MODULE_COLOR, type Module } from "@/lib/bands";
import { cn } from "@/lib/utils";

const card = "rounded-lg bg-sheet p-4 text-sm shadow-tile";
const note = "text-[13px] text-soft";

/** One module's tile on the landing page: its name, its length on exam day and a picture of the task. */
function Tile({ module, time, className, children }: { module: Module; time: string; className: string; children: ReactNode }) {
  return (
    <article className={cn("flex flex-col gap-5 rounded-2xl p-5 ring-1 ring-inset sm:p-6", className)}>
      <div className="flex items-baseline justify-between">
        <h2 className="flex items-center gap-2 text-[17px] font-semibold">
          <span aria-hidden className={cn("size-2.5 rounded-full", MODULE_COLOR[module])} />
          {module}
        </h2>
        <span className="text-sm text-soft">{time}</span>
      </div>
      <div aria-hidden>{children}</div>
    </article>
  );
}

export function ModuleTiles() {
  return (
    <div id="modules" className="mt-14 grid scroll-mt-24 gap-4 sm:mt-16 md:grid-cols-2 lg:grid-cols-12">
      <Tile module="Listening" time="30 minutes" className="bg-listening/9 ring-listening/16 lg:col-span-5">
        <div className={card}>
          <div className="flex items-baseline justify-between">
            <span className="font-medium">Part 1</span>
            <span className="font-display text-[22px] tabular-nums">28:41</span>
          </div>
          <p className={cn(note, "mt-2")}>Complete the form. Write ONE WORD AND/OR A NUMBER for each answer.</p>
          <p className="mt-3 font-medium">Library membership form</p>
          <dl className="mt-2 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5">
            <dt className="text-soft">Surname</dt>
            <dd className="w-fit rounded-[6px] px-2 py-0.5 ring-1 ring-input">Morgan</dd>
            <dt className="text-soft">Postcode</dt>
            <dd className="w-fit rounded-[6px] px-2 py-0.5 ring-1 ring-input">CB2 1TN</dd>
            <dt className="text-soft">Preferred day</dt>
            <dd className="w-fit rounded-[6px] px-2 py-0.5 ring-2 ring-listening">Thurs</dd>
          </dl>
          <div className="mt-4 flex items-center gap-3">
            <span className="h-1 flex-1 overflow-hidden rounded-full bg-panel-strong">
              <span className="block h-full w-2/5 rounded-full bg-listening" />
            </span>
            <span className={note}>Playing</span>
          </div>
        </div>
      </Tile>

      <Tile module="Reading" time="60 minutes" className="bg-reading/9 ring-reading/16 lg:col-span-7">
        <div className={card}>
          <p className={note}>Questions 8–10. Do the following statements agree with the information in the passage?</p>
          <ul className="mt-3 flex flex-col gap-2.5">
            {[
              ["Libraries in the study lent more books each year.", "True"],
              ["Most readers preferred printed editions.", "Not given"],
              ["Opening hours were cut in every city.", "False"],
            ].map(([statement, answer], i) => (
              <li key={statement} className="flex items-center justify-between gap-3">
                <span>
                  <span className="mr-2 text-soft tabular-nums">{8 + i}</span>
                  {statement}
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded-[6px] px-2 py-0.5 text-[13px]",
                    answer === "Not given" ? "bg-reading text-white" : "bg-panel-strong"
                  )}
                >
                  {answer}
                </span>
              </li>
            ))}
          </ul>
          <p className={cn(note, "mt-3 border-t pt-3")}>
            9 · The passage gives no figures on format, so this is Not given.
          </p>
        </div>
      </Tile>

      <Tile module="Writing" time="60 minutes" className="bg-writing/9 ring-writing/16 lg:col-span-7">
        <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
          <div className={cn(card, "leading-relaxed")}>
            <p className={note}>Task 2 · sample marking</p>
            <p className="mt-2">
              Many people <del className="text-bad">believes</del>{" "}
              <ins className="rounded bg-writing/18 px-1 no-underline">believe</ins> that universities should prepare
              graduates for work, not only for further study.
            </p>
            <p className={cn(note, "mt-2")}>Subject–verb agreement: a plural subject takes “believe”.</p>
          </div>
          <dl className={cn(card, "text-[13px]")}>
            {[
              ["Task response", "6.5"],
              ["Coherence and cohesion", "7.0"],
              ["Lexical resource", "6.5"],
              ["Grammatical range", "6.0"],
            ].map(([criterion, band]) => (
              <div key={criterion} className="flex items-baseline justify-between gap-2 border-b py-1.5 last:border-0">
                <dt className="text-soft">{criterion}</dt>
                <dd className="font-medium tabular-nums">{band}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Tile>

      <Tile module="Speaking" time="11 to 14 minutes" className="bg-speaking/9 ring-speaking/16 lg:col-span-5">
        <div className={card}>
          <p className={note}>Part 2 cue card</p>
          <p className="mt-2 font-medium">Describe a place where you like to study.</p>
          <p className={cn(note, "mt-1")}>One minute to prepare. Then speak for up to two minutes.</p>
          <div className="mt-4 flex items-center gap-3 rounded-md bg-panel px-3 py-2">
            <span className="size-2 rounded-full bg-bad" />
            <span className="flex h-8 flex-1 items-center gap-[3px]">
              {[6, 14, 22, 12, 28, 18, 34, 20, 26, 10, 30, 16, 24, 8, 20, 12].map((height, i) => (
                <span key={i} className="w-full rounded-full bg-speaking" style={{ height, opacity: 0.35 + height / 52 }} />
              ))}
            </span>
            <span className="text-[13px] text-soft tabular-nums">1:12</span>
          </div>
        </div>
      </Tile>
    </div>
  );
}
