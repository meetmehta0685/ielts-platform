"use client";

import Link from "next/link";
import { useState } from "react";
import { Dot } from "@/components/dot";
import { Mark } from "@/components/mark";

const CHOICES = ["True", "False", "Not given"] as const;
type Choice = (typeof CHOICES)[number];

const STATEMENTS: { text: string; answer: Choice; why: string }[] = [
  {
    text: "The lamp’s springs came out of work on vehicles.",
    answer: "True",
    why: "He was working on car suspension. “Vehicles” is the passage’s “cars” in other words, which is how the test likes to hide a True.",
  },
  {
    text: "Carwardine set out to design a better lamp.",
    answer: "False",
    why: "The passage says the lamp was an afterthought. It contradicts the statement, so this is False.",
  },
  {
    text: "The lamp sold well in its first year.",
    answer: "Not given",
    why: "Probably true, and that’s the trap. The passage never mentions sales, so it’s Not given.",
  },
];

/** Three real-style reading questions, marked the moment they are answered. `next` is where a whole paper is sat. */
export function TryOne({ next }: { next: string }) {
  const [answers, setAnswers] = useState<(Choice | undefined)[]>([]);
  const score = STATEMENTS.filter((s, i) => answers[i] === s.answer).length;
  const done = STATEMENTS.every((_, i) => answers[i]);

  return (
    <section aria-labelledby="try" className="grid gap-x-20 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <div>
        <h2 id="try" className="title text-[34px] sm:text-[52px]">
          Try three questions.
        </h2>
        <p className="paper-text mt-5 max-w-[46ch] text-[18px]">
          George Carwardine designed car suspension for a living. In 1932, while working on a new arrangement of springs, he noticed that it
          could hold a weight still in any position. Only then did he think of putting a lamp on the end.
        </p>
      </div>
      <div>
        <ol className="border-t">
          {STATEMENTS.map(({ text, answer, why }, i) => {
            const chosen = answers[i];
            return (
              <li key={text} className="border-b py-5">
                <fieldset className="grid grid-cols-[26px_minmax(0,1fr)_20px]">
                  <legend className="sr-only">{text}</legend>
                  <span aria-hidden className="text-[17px] leading-[1.4] text-soft tabular-nums">
                    {i + 1}
                  </span>
                  <p aria-hidden className="text-[17px] leading-[1.4] font-medium">
                    {text}
                  </p>
                  <span className="row-span-2">
                    {chosen && <Mark key={chosen} correct={chosen === answer} delay={120} className="mt-0.5" />}
                  </span>
                  <div className="col-start-2 mt-1 flex flex-wrap gap-x-6">
                    {CHOICES.map((choice) => (
                      <label
                        key={choice}
                        className="relative inline-flex h-11 items-center gap-2.5 rounded-cell text-[16px] whitespace-nowrap"
                      >
                        <input
                          type="radio"
                          name={`try-${i}`}
                          checked={chosen === choice}
                          onChange={() => setAnswers((current) => Object.assign([...current], { [i]: choice }))}
                          className="dot-input"
                        />
                        <Dot />
                        {choice}
                      </label>
                    ))}
                  </div>
                </fieldset>
                {/* The row grows by its own height, so nothing below it jumps. */}
                <div
                  aria-live="polite"
                  className="grid grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity] duration-300 data-[open=true]:grid-rows-[1fr] data-[open=true]:opacity-100"
                  data-open={Boolean(chosen)}
                >
                  <p className="overflow-hidden pl-[26px] text-[15px] leading-relaxed text-soft">
                    {chosen && (
                      <>
                        <span className="sr-only">{chosen === answer ? "Correct. " : `Wrong, it is ${answer}. `}</span>
                        <span className="block pt-1 pb-1">{why}</span>
                      </>
                    )}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
        <div aria-live="polite" className="min-h-14 pt-5 pl-[26px]">
          {done && (
            <p className="animate-settle text-[17px] font-medium">
              {score} out of 3.{" "}
              <Link href={next} className="link">
                Sit a whole Reading paper
              </Link>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
