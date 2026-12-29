"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EssayPaper } from "@/components/exam/essay-paper";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { PAPERS, type WritingTask } from "@/lib/writing";

/** Choose a task and a question, then write it under exam conditions. */
export function WritingPractice() {
  const router = useRouter();
  const [task, setTask] = useState<WritingTask>("task2");
  const [sample, setSample] = useState(0);
  const [ownQuestion, setOwnQuestion] = useState("");
  const [started, setStarted] = useState(false);
  const paper = PAPERS[task];

  if (started) {
    return (
      <EssayPaper
        task={task}
        question={ownQuestion.trim() || paper.questions[sample]}
        context="Practice"
        onMarked={({ id }) => router.push(`/writing/${id}`)}
      />
    );
  }
  return (
    <Page
      title="Write an essay."
      lead={`${paper.name}: at least ${paper.minWords} words in ${paper.minutes} minutes. You get a band for each criterion and the errors marked in your text.`}
      actions={
        <SegmentedControl
          label="Writing task"
          value={task}
          onChange={(next) => {
            setTask(next);
            setSample(0);
          }}
          options={[
            { value: "task1", label: PAPERS.task1.name },
            { value: "task2", label: PAPERS.task2.name },
          ]}
        />
      }
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setStarted(true);
        }}
        className="flex max-w-[760px] flex-col gap-6"
      >
        <fieldset disabled={ownQuestion.trim() !== ""} className="flex flex-col gap-3 disabled:opacity-50">
          <legend className="mb-3 text-[15px] font-semibold">Choose a question</legend>
          {paper.questions.map((question, i) => (
            <label
              key={question}
              className="flex cursor-pointer gap-3 rounded-2xl p-5 leading-relaxed whitespace-pre-wrap ring-1 ring-input transition-colors hover:bg-panel has-checked:bg-brand-tint has-checked:ring-2 has-checked:ring-brand"
            >
              <input
                type="radio"
                name="sample"
                checked={i === sample}
                onChange={() => setSample(i)}
                className="mt-1 size-4 shrink-0 accent-brand"
              />
              {question}
            </label>
          ))}
        </fieldset>
        <Field label="Or paste your own">
          <Textarea
            value={ownQuestion}
            onChange={(event) => setOwnQuestion(event.target.value)}
            minLength={10}
            maxLength={4000}
            placeholder="The full wording of the task"
          />
        </Field>
        <Button type="submit" variant="accent" size="lg" className="self-start">
          Start writing
        </Button>
      </form>
    </Page>
  );
}
