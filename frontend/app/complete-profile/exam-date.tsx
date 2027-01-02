"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";

/** The exam's date. A new one can't be in the past; an old saved one doesn't stop the other answers being changed. */
export function ExamDate({ saved }: { saved?: string }) {
  const [error, setError] = useState("");

  /** What is wrong with a date that has been typed, which also stops the form being sent. */
  const check = (input: HTMLInputElement) => {
    const today = new Date().toLocaleDateString("en-CA");
    const isPast = input.value !== "" && input.value < today && input.value !== saved;
    const message = isPast ? "That date has passed. Check the year." : "";
    input.setCustomValidity(message);
    return message;
  };

  return (
    <>
      <Input
        id="exam-date"
        type="date"
        name="exam_date"
        defaultValue={saved}
        required
        aria-invalid={error !== ""}
        aria-describedby={error ? "exam-date-error" : undefined}
        // A year is briefly in the past while it is being typed, so the message waits until they are done.
        onChange={(event) => {
          const message = check(event.currentTarget);
          setError((shown) => (shown === message ? shown : ""));
        }}
        onBlur={(event) => setError(check(event.currentTarget))}
        onInvalid={(event) => {
          // Said here under the field, in place of the browser's bubble.
          event.preventDefault();
          event.currentTarget.focus();
          setError(check(event.currentTarget) || "Add your exam date. If you haven’t booked yet, a guess is fine.");
        }}
        className="max-w-[220px] text-[17px] aria-invalid:border-accent"
      />
      <p id="exam-date-error" role="alert" className="text-[15px] font-medium text-accent not-empty:mt-2">
        {error}
      </p>
    </>
  );
}
