"use client";

import { useState, type ComponentProps } from "react";
import { Loader } from "@/components/mark";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { errorMessage, post } from "@/lib/client";
import type { StudyPlan } from "@/lib/plan";
import { forgetOldPlan } from "./actions";

/** Builds the plan. With one there already, of which `ticked` tasks are done, it asks before replacing it. */
export function BuildPlan({
  ticked,
  onBuilt,
  onFailed,
  children,
  ...props
}: {
  ticked?: number;
  onBuilt: (plan: StudyPlan) => void;
  /** Why it failed, or null on a new try. Show it until then: nobody watches for the whole twenty seconds. */
  onFailed: (reason: string | null) => void;
} & ComponentProps<typeof Button>) {
  const [asking, setAsking] = useState(false);
  const [building, setBuilding] = useState(false);

  const build = async () => {
    setAsking(false);
    setBuilding(true);
    onFailed(null);
    try {
      onBuilt(await (await post("/api/plan")).json());
      // Today and the Back button would otherwise still show the old one. The plan is saved and shown already.
      forgetOldPlan().catch(() => {});
    } catch (error) {
      onFailed(errorMessage(error));
    }
    setBuilding(false);
  };

  return (
    <>
      {building ? (
        <div role="status" className="flex animate-settle items-center gap-4">
          <Loader />
          <span className="text-[15px] font-medium">Writing your plan, about 20 seconds…</span>
        </div>
      ) : (
        <Button {...props} onClick={() => (ticked === undefined ? build() : setAsking(true))}>
          {children}
        </Button>
      )}
      <Dialog
        open={asking}
        title="Start the plan again?"
        body={`The new plan uses your latest bands. It replaces this one${ticked ? `, along with the ${ticked === 1 ? "task" : `${ticked} tasks`} you have ticked` : ""}.`}
        onClose={() => setAsking(false)}
      >
        <Button variant="secondary" onClick={build}>
          Replace it
        </Button>
        <Button onClick={() => setAsking(false)}>Keep this plan</Button>
      </Dialog>
    </>
  );
}
