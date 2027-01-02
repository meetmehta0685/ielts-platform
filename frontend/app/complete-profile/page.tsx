import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { z } from "zod";
import { BandPicker } from "@/components/band";
import { Dot } from "@/components/dot";
import { BrandLink } from "@/components/page";
import { MODULES } from "@/lib/bands";
import { displayName, requireUser } from "@/lib/supabase-server";
import { ExamDate } from "./exam-date";
import { safePath } from "@/lib/utils";
import { HoursField } from "./hours-field";
import { SaveForm } from "./save-form";

export const metadata: Metadata = { title: "Your exam" };

const BANDS = [4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9];

const band = z.coerce.number().refine((n) => BANDS.includes(n));
const profileSchema = z.object({
  target_band: band,
  current_band: z
    .literal("")
    .transform(() => null)
    .or(band),
  exam_date: z.iso.date(),
  study_hours_per_day: z.coerce.number().int().min(1).max(24),
  weak_areas: z.array(z.enum(MODULES)),
});

async function saveProfile(form: FormData) {
  "use server";
  const { user, supabase } = await requireUser();
  const profile = profileSchema.parse({ ...Object.fromEntries(form), weak_areas: form.getAll("weak_areas") });
  const { error } = await supabase.from("profiles").upsert({ id: user.id, ...profile });
  if (error) throw error;
  redirect(safePath(String(form.get("next"))));
}

export default async function CompleteProfilePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const { user, supabase } = await requireUser();
  const { data: profile, error } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (error) throw error;
  const isSetUp = Boolean(profile);
  // Signing up with Google can turn out to be signing in.
  if (isSetUp && next) redirect(safePath(next));

  return (
    <div className="mx-auto max-w-[640px] px-5 pb-20 sm:px-8">
      <header className="flex h-16 items-center">
        <BrandLink href={isSetUp ? "/dashboard" : "/"} />
      </header>

      <main className="pt-6 sm:pt-12">
        <h1 className="title text-[34px] wrap-anywhere sm:text-[42px]">
          {isSetUp ? "Your exam" : `Hello, ${displayName(user).split(" ")[0]}`}
        </h1>
        <p className="mt-3 max-w-[54ch] text-[17px] leading-snug text-soft">
          {isSetUp
            ? "Your countdown, your target and your next plan all follow from these."
            : "Five quick questions, so your countdown, target and plan fit you."}
        </p>

        <SaveForm save={saveProfile} isSetUp={isSetUp}>
          <input type="hidden" name="next" value={safePath(next)} />
          <Row title="Which band do you need?" hint="The overall band your university, employer or visa asks for.">
            <BandPicker name="target_band" label="Target band" defaultValue={profile?.target_band ?? 7} />
          </Row>
          <Row title="Where are you now?" hint="Your last result, or your best guess.">
            <BandPicker
              name="current_band"
              label="Current band"
              defaultValue={profile?.current_band ?? null}
              unsure="Not taken it, or not sure"
            />
          </Row>
          <Row title="When is your exam?" hint="A guess is fine. You can change it whenever you like." htmlFor="exam-date">
            <ExamDate saved={profile?.exam_date} />
          </Row>
          <Row title="How many hours a day can you study?" hint="We fit each week to this." htmlFor="hours">
            <HoursField defaultValue={profile?.study_hours_per_day ?? 2} />
          </Row>
          <Row title="Which papers need the most work?" hint="Your plan starts with these. Leave it blank if you don’t know.">
            <div role="group" aria-label="Papers that need the most work" className="flex flex-wrap gap-x-7">
              {MODULES.map((module) => (
                <label key={module} className="relative inline-flex h-12 items-center gap-3 rounded-cell text-[16px]">
                  <input
                    type="checkbox"
                    name="weak_areas"
                    value={module}
                    defaultChecked={profile?.weak_areas.includes(module)}
                    className="dot-input"
                  />
                  <Dot check />
                  {module}
                </label>
              ))}
            </div>
          </Row>
        </SaveForm>
      </main>
    </div>
  );
}

function Row({ title, hint, htmlFor, children }: { title: string; hint: string; htmlFor?: string; children: ReactNode }) {
  const Label = htmlFor ? "label" : "h2";
  return (
    <section className="border-t py-8">
      <Label {...(htmlFor && { htmlFor })} className="block text-[18px] leading-snug font-semibold tracking-[-0.01em]">
        {title}
      </Label>
      <p className="mt-0.5 text-[16px] text-soft">{hint}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}
