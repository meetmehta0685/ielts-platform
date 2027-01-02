import type { ReactNode } from "react";
import Link from "next/link";
import { BandCalculator } from "@/components/landing/band-calculator";
import { Scale } from "@/components/landing/scale";
import { TryOne } from "@/components/landing/try-one";
import { BrandLink } from "@/components/page";
import { Pile } from "@/components/pile";
import { MarkedScript } from "@/components/results/marked-script";
import { ButtonLink } from "@/components/ui/button";
import type { Module } from "@/lib/bands";
import { BRAND } from "@/lib/brand";
import { getUser } from "@/lib/supabase-server";
import { cn } from "@/lib/utils";

const wrap = "mx-auto w-full max-w-[1120px] px-5 sm:px-10";
const heading = "title max-w-[22ch] text-[34px] text-pretty sm:text-[52px]";
const section = cn(wrap, "pt-24 lg:pt-36");

const SAMPLE = {
  essay:
    "Many people believes that universities should prepare students for work. In my opinion, a degree should do more than this. Employers can teach a job in few months, but they cannot teach somebody how to think. For example, my brother studied history and now he manage a hospital. He says the reading was very very useful, because it learned him to ask who is speaking and why.",
  corrections: [
    { original: "believes", correction: "believe", explanation: "“People” is plural, so the verb loses its s." },
    { original: "in few months", correction: "in a few months", explanation: "“A few” means some. “Few” on its own means hardly any." },
    { original: "he manage", correction: "he manages", explanation: "He, she and it take an s in the present tense." },
    {
      original: "very very useful",
      correction: "invaluable",
      explanation: "Repeating “very” holds vocabulary back. One exact word does more.",
    },
    {
      original: "it learned him",
      correction: "it taught him",
      explanation: "A teacher teaches and a student learns. Examiners notice this pair.",
    },
  ],
};

const SITTING: { module: Module; time: string; body: string }[] = [
  { module: "Listening", time: "30 min", body: "Answer as you listen. On exam day it plays once; here you can go back." },
  { module: "Reading", time: "60 min", body: "Passage on one side, questions on the other, and a reason for every mark you drop." },
  { module: "Writing", time: "60 min", body: "Task 1 in 20 minutes, Task 2 in 40, each marked on the four official criteria." },
  {
    module: "Speaking",
    time: "11 to 14 min",
    body: "Practise a part at a time, or sit a live voice interview with an AI examiner in the mock.",
  },
];

const FAQ: { question: string; answer: ReactNode }[] = [
  {
    question: "Is this an official IELTS score?",
    answer:
      "No, it’s an estimate. AI marks Writing and Speaking against the public band descriptors, and Reading and Listening marks are scaled to the usual 40-question table. Only a test centre can give you an official result.",
  },
  {
    question: "How close is it to the real test?",
    answer:
      "The timing, the layout and the question types follow the computer-delivered test. The practice papers are shorter: one passage or recording with five questions. The full mock runs all four papers in order, with Writing Task 2 only.",
  },
  {
    question: "What does it cost?",
    answer: "Nothing. Make an account with your email or Google and every paper is open. There’s no paid plan.",
  },
  {
    question: "How is my speaking marked?",
    answer:
      "Your answer is written down, then marked on fluency and coherence, vocabulary, grammar and pronunciation. Pronunciation is judged from the written version, so treat that one as a guess.",
  },
  {
    question: "Academic or General Training?",
    answer:
      "Reading and Listening are Academic in style. Writing Task 1 has both an Academic data question and a General Training letter, and Task 2 essays suit both.",
  },
  {
    question: "Who can see my work?",
    answer: (
      <>
        No other learner can. AI services read your answers to mark them, and recordings are thrown away as soon as they’ve been written
        down.{" "}
        <Link href="/privacy" className="link">
          Who reads what
        </Link>
      </>
    ),
  },
];

export default async function LandingPage() {
  const signedIn = Boolean(await getUser());
  const start = signedIn ? { href: "/dashboard", label: "Back to your papers" } : { href: "/auth/signup", label: "Start practising, free" };

  return (
    <div id="top" className="overflow-x-clip">
      <header className="sticky top-0 z-40 bg-page/92 backdrop-blur-md">
        <nav aria-label="Main" className={cn(wrap, "flex h-16 items-center justify-between gap-2 sm:gap-6")}>
          <BrandLink href="/" />
          <div className="flex items-center gap-1 sm:gap-2">
            <a href="#marking" className="hidden h-11 items-center px-3 text-[15px] text-soft transition-colors hover:text-ink md:flex">
              How it marks
            </a>
            <a href="#calculator" className="hidden h-11 items-center px-3 text-[15px] text-soft transition-colors hover:text-ink md:flex">
              Band calculator
            </a>
            {signedIn ? (
              <ButtonLink href="/dashboard" size="sm" className="h-10">
                Your papers
              </ButtonLink>
            ) : (
              <>
                <ButtonLink href="/auth/login" variant="ghost" size="sm" className="h-10 px-3.5 max-[359px]:px-2.5">
                  Sign in
                </ButtonLink>
                <ButtonLink href="/auth/signup" size="sm" className="h-10">
                  Start free
                </ButtonLink>
              </>
            )}
          </div>
        </nav>
      </header>

      <main>
        <section className={cn(wrap, "pt-10 lg:pt-14")}>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center">
            <div>
              <h1 className="display text-[clamp(56px,7.2vw,104px)] whitespace-nowrap">
                You’re
                <br />
                half a band
                <br />
                away.
              </h1>
              <p className="mt-6 max-w-[38ch] text-[18px] leading-normal text-pretty text-soft sm:text-[20px]">
                Sit timed IELTS papers, have them marked on the spot, and see exactly where that half band went.
              </p>
              <ButtonLink href={start.href} size="lg" className="mt-7">
                {start.label}
              </ButtonLink>
            </div>
            <Pile signedIn={signedIn} className="lg:ml-4" />
          </div>
          <div className="mt-14 lg:mt-8">
            <Scale />
          </div>
        </section>

        <div data-paper="Reading" className={section}>
          <TryOne next={signedIn ? "/reading" : "/auth/signup?redirect=%2Freading"} />
        </div>

        <section
          id="marking"
          data-paper="Writing"
          className="on-stock mt-28 scroll-mt-16 py-16 lg:mt-44 lg:py-28"
          aria-labelledby="marking-title"
        >
          <div className={wrap}>
            <h2 id="marking-title" className={heading}>
              Every slip, corrected in place. <span className="text-soft">With the reason beside it.</span>
            </h2>
            <div className="sheet mt-10 px-5 py-7 sm:px-12 sm:py-12 lg:mt-14">
              <MarkedScript essay={SAMPLE.essay} corrections={SAMPLE.corrections} compact />
            </div>
          </div>
        </section>

        <section id="calculator" className={cn(section, "lg:pt-44")} aria-labelledby="calculator-title">
          <h2 id="calculator-title" className={cn(heading, "mb-12")}>
            One paper can move the whole thing. <span className="text-soft">Nudge Writing up half a band and see.</span>
          </h2>
          <BandCalculator />
        </section>

        <section className={section} aria-labelledby="papers-title">
          <h2 id="papers-title" className={cn(heading, "mb-12")}>
            Take one paper, or the whole morning. <span className="text-soft">The full mock runs all four and ends in one report.</span>
          </h2>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-4">
            {SITTING.map(({ module, time, body }) => (
              <li key={module} data-paper={module}>
                <Link
                  href={signedIn ? `/${module.toLowerCase()}` : "/auth/signup"}
                  className="on-stock group flex h-full flex-col gap-3 p-5 -outline-offset-4 sm:p-6 lg:min-h-[340px]"
                >
                  <h3 className="text-[28px] leading-none font-medium tracking-[-0.035em] lg:text-[34px]">{module}</h3>
                  <p className="text-[16px] leading-normal text-pretty text-soft lg:mt-auto">{body}</p>
                  <span className="text-[16px] font-medium underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-current">
                    {time}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <section
          id="questions"
          className={cn(section, "grid gap-x-20 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]")}
          aria-labelledby="faq-title"
        >
          <h2 id="faq-title" className={heading}>
            Fair questions.
          </h2>
          <div className="border-t">
            {FAQ.map(({ question, answer }) => (
              <details key={question} className="group border-b">
                <summary className="flex min-h-16 list-none items-center justify-between gap-4 text-[17px] leading-snug font-medium [&::-webkit-details-marker]:hidden">
                  {question}
                  <span
                    aria-hidden
                    className="text-[22px] leading-none font-normal text-soft transition-transform duration-200 group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="max-w-[60ch] pb-6 text-[16px] leading-relaxed text-soft">{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={cn(section, "pb-24 lg:pb-32")} aria-labelledby="end-title">
          <h2 id="end-title" className="display text-[clamp(44px,7.4vw,96px)]">
            Your first paper is ready.
          </h2>
          <ButtonLink href={start.href} size="lg" className="mt-7">
            {start.label}
          </ButtonLink>
        </section>
      </main>

      <footer className="border-t">
        <div
          className={cn(
            wrap,
            "flex flex-col gap-5 py-9 text-[14px] leading-relaxed text-soft md:flex-row md:items-start md:justify-between",
          )}
        >
          <p className="max-w-[70ch]">
            {BRAND} is an independent practice tool, not affiliated with IELTS, the British Council, IDP or Cambridge University Press &
            Assessment. Bands shown here are estimates.
          </p>
          <nav aria-label="Footer" className="flex shrink-0 gap-5">
            <Link href="/privacy" className="link py-1">
              Privacy
            </Link>
            <a href="#top" className="link py-1">
              Back to top
            </a>
          </nav>
        </div>
        {/* The name, half of it. */}
        <p
          aria-hidden
          className={cn(
            wrap,
            "h-[0.5em] overflow-hidden indent-[-0.07em] text-[clamp(72px,21.5vw,246px)] leading-[0.92] font-semibold tracking-[-0.06em] whitespace-nowrap select-none",
          )}
        >
          {BRAND}
        </p>
      </footer>
    </div>
  );
}
