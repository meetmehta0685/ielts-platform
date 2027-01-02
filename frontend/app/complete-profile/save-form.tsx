"use client";

import { startTransition, useState, type ReactNode } from "react";
import { unstable_rethrow } from "next/navigation";
import { ErrorNote } from "@/components/page";
import { Button, ButtonLink } from "@/components/ui/button";
import { OFFLINE } from "@/lib/client";

/** The form around the exam questions. When saving fails, the answers stay as they are, to be sent again. */
export function SaveForm({ save, isSetUp, children }: { save: (form: FormData) => Promise<void>; isSetUp: boolean; children: ReactNode }) {
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <form
      className="mt-10"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setSaving(true);
        setFailed(false);
        startTransition(async () => {
          try {
            await save(form);
          } catch (error) {
            // Going on to Today arrives as an error too, and is not one.
            unstable_rethrow(error);
            setFailed(true);
            setSaving(false);
          }
        });
      }}
    >
      {children}
      <div className="border-t pt-8">
        {failed && (
          <div className="mb-5">
            <ErrorNote title="That didn’t save.">
              {navigator.onLine ? "Something went wrong on our side. Your answers are still here, so try again." : OFFLINE}
            </ErrorNote>
          </div>
        )}
        <div className="flex gap-2 max-sm:flex-col">
          <Button type="submit" size="lg" disabled={saving}>
            {saving ? "Saving…" : isSetUp ? "Save" : "Save and start"}
          </Button>
          {isSetUp && (
            <ButtonLink href="/dashboard" variant="ghost" size="lg">
              Cancel
            </ButtonLink>
          )}
        </div>
      </div>
    </form>
  );
}
