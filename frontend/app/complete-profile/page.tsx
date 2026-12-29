import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { z } from "zod";
import { PageTitle, ProductMark } from "@/components/page";
import { ButtonLink } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatBand, MODULES } from "@/lib/bands";
import { displayName, requireUser } from "@/lib/supabase-server";

export const metadata: Metadata = { title: "Your exam" };

const BANDS = [4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9];

const band = z.coerce.number().refine((n) => BANDS.includes(n));
const profileSchema = z.object({
  target_band: band,
  current_band: z.literal("").transform(() => null).or(band),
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
  redirect("/dashboard");
}

export default async function CompleteProfilePage() {
  const { user, supabase } = await requireUser();
  const { data: profile, error } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (error) throw error;
  const isSetUp = Boolean(profile?.exam_date);
  const bandOptions = BANDS.map((n) => (
    <option key={n} value={n}>
      Band {formatBand(n)}
    </option>
  ));

  return (
    <>
      <header className="flex h-16 items-center border-b px-4 sm:px-8">
        <Link href={isSetUp ? "/dashboard" : "/"} className="flex items-center gap-2.5 text-[15px] font-medium">
          <ProductMark />
          IELTS Prep
        </Link>
      </header>

      <main className="mx-auto w-full max-w-[1132px] px-4 pt-8 pb-20 sm:px-6 lg:pt-[72px]">
        <PageTitle
          title={isSetUp ? "Your exam and targets." : `${displayName(user).split(" ")[0]}, tell us about your exam.`}
          lead="These set your countdown, the target line on your scores and the shape of your study plan."
        />

        <form action={saveProfile} className="mt-10 lg:mt-12">
          <div className="flex flex-col gap-8 divide-y [&>:not(:last-child)]:pb-8">
            <Row title="Your bands" lead="The overall band you need, and where you think you are now.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Target band">
                  <Select name="target_band" defaultValue={profile?.target_band ?? 7}>
                    {bandOptions}
                  </Select>
                </Field>
                <Field label="Current band">
                  <Select name="current_band" defaultValue={profile?.current_band ?? ""}>
                    <option value="">Not taken yet, or not sure</option>
                    {bandOptions}
                  </Select>
                </Field>
              </div>
            </Row>

            <Row title="Your exam" lead="We count down to this date and fit each week to the hours you have.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Exam date">
                  <Input type="date" name="exam_date" defaultValue={profile?.exam_date} required />
                </Field>
                <Field label="Study hours a day">
                  <Input
                    type="number"
                    name="study_hours_per_day"
                    min={1}
                    max={24}
                    defaultValue={profile?.study_hours_per_day ?? 2}
                    required
                  />
                </Field>
              </div>
            </Row>

            <Row title="Focus modules" lead="The modules that need the most work. Your plan starts with these.">
              <fieldset className="flex flex-wrap gap-2">
                <legend className="mb-2 text-sm font-medium">Modules to focus on</legend>
                {MODULES.map((module) => (
                  <label
                    key={module}
                    className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-sheet px-4 text-[15px] ring-1 ring-input transition-colors hover:bg-panel-strong"
                  >
                    <input
                      type="checkbox"
                      name="weak_areas"
                      value={module}
                      defaultChecked={profile?.weak_areas?.includes(module)}
                      className="size-4 accent-brand"
                    />
                    {module}
                  </label>
                ))}
              </fieldset>
            </Row>
          </div>

          <div className="mt-8 flex justify-end gap-3">
            {isSetUp && (
              <ButtonLink href="/dashboard" variant="ghost">
                Cancel
              </ButtonLink>
            )}
            <SubmitButton variant="accent">{isSetUp ? "Save changes" : "Save and open my dashboard"}</SubmitButton>
          </div>
        </form>
      </main>
    </>
  );
}

function Row({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 lg:grid-cols-12 lg:gap-8">
      <div className="lg:col-span-4 lg:pt-1.5">
        <h2 className="font-medium">{title}</h2>
        <p className="mt-1 text-sm text-soft">{lead}</p>
      </div>
      <div className="rounded-2xl bg-panel p-4 sm:p-5 lg:col-span-8">{children}</div>
    </section>
  );
}
