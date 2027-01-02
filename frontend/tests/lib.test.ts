import assert from "node:assert/strict";
import { test } from "node:test";
import { gapInWords, overallBand, rawScoreToBand } from "../lib/bands.ts";
import { answerLabel, grade, type KeyedQuestion, type Question } from "../lib/exam.ts";
import { findMocks } from "../lib/mocks.ts";
import { applyCorrections, limitMark, realCorrections, withOverallBand, withoutSound } from "../lib/marking.ts";
import {
  chosenFirst,
  nextTask,
  parsePlan,
  planFault,
  planProgress,
  scheduledPage,
  scheduledWeek,
  taskPage,
  withoutPaperNumbers,
} from "../lib/plan.ts";
import { cleanTranscript } from "../lib/transcript.ts";
import { safePath, sentence } from "../lib/utils.ts";

test("overall band rounds .25 and .75 up", () => {
  assert.equal(overallBand([6.5, 6, 6, 6]), 6);
  assert.equal(overallBand([6.5, 6, 6, 6.5]), 6.5);
  assert.equal(overallBand([7, 7, 6.5, 6.5]), 7);
});

test("raw scores scale to the 40-question table", () => {
  assert.equal(rawScoreToBand("reading", 0, 5), 0);
  assert.equal(rawScoreToBand("reading", 4, 5), 7);
  assert.equal(rawScoreToBand("listening", 4, 5), 7.5);
  assert.equal(rawScoreToBand("listening", 5, 5), 9);
});

test("grading ignores case and spacing, and counts blanks as wrong", () => {
  const questions = [
    { id: 1, type: "fill-gap", text: "", answer: "ground floor" },
    { id: 2, type: "true-false-not-given", text: "", answer: "NOT GIVEN" },
  ] as KeyedQuestion[];
  const { score, details } = grade(questions, { 1: " Ground  Floor " });
  assert.equal(score, 1);
  assert.deepEqual(details[2], { correct: false, correctAnswer: "NOT GIVEN", submittedAnswer: "" });
});

test("stored answers read back with their option text", () => {
  const question: Question = { id: 1, type: "multiple-choice", text: "", options: ["Steel", "Brick"] };
  assert.equal(answerLabel(question, "B"), "B. Brick");
  assert.equal(answerLabel({ ...question, type: "true-false-not-given" }, "NOT GIVEN"), "Not given");
});

test("sign-in only ever returns to this site", () => {
  assert.equal(safePath("/speaking?part=2"), "/speaking?part=2");
  for (const path of [null, "", "https://evil.com", "//evil.com", "/\\evil.com", "/.//evil.com", "/\t/evil.com"]) {
    assert.equal(safePath(path), "/dashboard", String(path));
  }
});

test("transcripts lose invented sign-offs and repeated sentences", () => {
  assert.equal(cleanTranscript(" Thank you. "), "");
  assert.equal(cleanTranscript("Thank you. Thank you."), "");
  assert.equal(cleanTranscript("I like tea. I like tea. And coffee."), "I like tea. And coffee.");
});

test("a mark's overall band comes from its criteria", () => {
  const mark = { fluency_coherence: 6, lexical_resource: 6, grammatical_range: 6, pronunciation: 7, feedback_json: {} };
  assert.equal(withOverallBand(mark).band_score, 6.5);
});

/** An essay as it is shown, with each change as [from>to] and each correction ending in a *. */
const marked = (essay: string, ...corrections: [original: string, correction: string][]) => {
  const { pieces, unplaced } = applyCorrections(
    essay,
    corrections.map(([original, correction]) => ({ original, correction, explanation: "" })),
  );
  const show = (piece: (typeof pieces)[number]) =>
    typeof piece === "string" ? piece : `${piece.parts.map((p) => (typeof p === "string" ? p : `[${p.from}>${p.to}]`)).join(" ")}*`;
  return { text: pieces.map(show).join(""), unplaced: unplaced.length };
};

test("corrections are set into the essay in order, skipping overlaps and misquotes", () => {
  assert.deepEqual(
    marked("He go home but they was out.", ["they was", "x"], ["He go", "x"], ["go home", "x"], ["not there", "x"], ["", "x"]),
    {
      text: "[He go>x]* home but [they was>x]* out.",
      unplaced: 3,
    },
  );
});

test("corrections match whole words, whatever punctuation they quote", () => {
  assert.equal(marked("A good friend, he go home.", ["go", "goes"]).text, "A good friend, he [go>goes]* home.");
  assert.equal(marked("Home, he (she) said", [", he (she)", ""]).text, "Home[, he (she)>]* said");
});

test("only the words a correction changes are marked", () => {
  assert.equal(
    marked("They have it. It have both advantages.", ["It have both advantages", "It has both advantages"]).text,
    "They have it. It [have>has]* both advantages.",
  );
  assert.equal(
    marked("they expects to find a good job after graduate. If", [
      "expects to find a good job after graduate.",
      "expect to find a good job after graduation.",
    ]).text,
    "they [expects>expect]* to find a good job after [graduate.>graduation.]* If",
  );
  assert.equal(marked("I go school now", ["go school", "go to school"]).text, "I go [>to]* school now");
  assert.equal(marked("so many came", ["many", "many people"]).text, "so many[> people]* came");
  assert.equal(marked("to school", ["school", "the school"]).text, "to [>the ]*school");
  assert.equal(marked("In the both cases", ["the both cases", "both cases"]).text, "In [the>]* both cases");
  assert.equal(marked("very very useful", ["very very useful", "invaluable"]).text, "[very very useful>invaluable]*");
});

test("plan progress finds the current week", () => {
  const plan = {
    weekly_plans: [
      { focus: "Reading", tasks: ["a", "b"] },
      { focus: "Writing", tasks: ["c"] },
    ],
    mock_schedule: [],
    mentor_advice: "",
  };
  const progress = (completed_tasks: string[]) => planProgress(parsePlan({ ...plan, completed_tasks })!);
  assert.equal(progress([]).current.number, 1);
  assert.equal(progress(["1-0", "1-1", "9-9"]).current.number, 2);
  assert.equal(progress(["1-0", "1-1", "9-9"]).completed, 2);
  assert.equal(progress(["1-0", "1-1", "2-0"]).current.number, 2);
  assert.equal(parsePlan({ weekly_plans: [] }), null);
});

test("a task leads to the page it is done on", () => {
  const href = (task: string) => taskPage(task)?.href ?? null;
  assert.equal(href("Sit a Reading paper against the clock"), "/reading");
  assert.equal(href("Write one Task 2 essay in 40 minutes"), "/writing?task=task2");
  assert.equal(href("Record two Part 2 answers"), "/speaking?part=2");
  assert.equal(href("Go back over every correction in your last essay"), "/records");
  assert.equal(href("Sit the full mock test"), "/simulator");
  assert.equal(href("Learn ten new words"), null);
});

test("a correction that changes nothing is dropped", () => {
  const fix = { original: "he manage", correction: "he manages", explanation: "" };
  assert.deepEqual(realCorrections([fix, { original: "who want", correction: "who want ", explanation: "fine" }]), [fix]);
});

test("a mock is the full interview and the three papers handed in just before it", () => {
  const record = (module: "Listening" | "Reading" | "Writing" | "Speaking", hour: number, title: string = module) => ({
    module,
    title,
    rawScore: null,
    band: 6,
    date: `2027-01-01T${String(hour).padStart(2, "0")}:00:00+00:00`,
    href: `/${module.toLowerCase()}/${module[0]}${hour}`,
  });
  const interview = record("Speaking", 12, "Full speaking interview");
  const sitting = [interview, record("Writing", 11), record("Reading", 10), record("Listening", 9)];
  const older = [record("Reading", 8), record("Listening", 7)];
  assert.deepEqual(
    findMocks([...sitting, ...older]).map(({ overall, href }) => [overall, href]),
    [[6, "/simulator/report?listening=L9&reading=R10&writing=W11&speaking=S12"]],
  );
  // A skipped paper, an ordinary speaking answer, or papers from long before don't make one.
  assert.deepEqual(findMocks([interview, record("Reading", 10), record("Listening", 9), ...older]), []);
  assert.deepEqual(findMocks([record("Speaking", 12), ...sitting.slice(1)]), []);
  assert.deepEqual(findMocks([...sitting.slice(0, 3), record("Listening", 1)]), []);
});

test("remarks about sound are dropped from a marked transcript", () => {
  assert.equal(
    withoutSound(
      "You answer directly. Your pronunciation is clear, but vary your stress patterns. “A lot of stress at work” is a good phrase!",
    ),
    "You answer directly. “A lot of stress at work” is a good phrase!",
  );
  assert.equal(withoutSound("You pause often."), "");
  assert.equal(withoutSound("Aim for 6.5 by linking ideas.\n\nGive one example."), "Aim for 6.5 by linking ideas.\n\nGive one example.");
});

test("a correction that only repeats a placed one is dropped, and others without a place are kept", () => {
  const why = "why";
  const { unplaced } = applyCorrections("As noted in earlier, costs rise.", [
    { original: "noted in earlier", correction: "noted earlier", explanation: why },
    { original: "As noted in earlier", correction: "As noted earlier", explanation: why },
    { original: "cost is rise", correction: "costs rise", explanation: why },
  ]);
  assert.equal(unplaced.length, 1);
});

test("a phrase from the model is set as a sentence", () => {
  assert.equal(sentence("measure progress and adjust timing"), "Measure progress and adjust timing.");
  assert.equal(sentence(" Reach 6.5. "), "Reach 6.5.");
  assert.equal(sentence(""), "");
});

test("a scheduled test leads to the paper it names, or to the mock", () => {
  assert.equal(scheduledPage("Full mock test"), "/simulator");
  assert.equal(scheduledPage("Listening paper 1"), "/listening");
  assert.equal(scheduledPage("Reading"), "/reading");
  assert.equal(scheduledPage("Listening mock test"), "/listening");
  assert.equal(scheduledPage("Writing Task 1"), "/writing?task=task1");
  assert.equal(scheduledPage("Full mock: Listening first"), "/simulator");
  assert.equal(scheduledPage("Overall check"), "/simulator");
  assert.deepEqual(
    [40, 0, 3].map((week) => scheduledWeek({ week }, 26)),
    [26, 1, 3],
  );
});

test("a plan that leaves out a weak paper, or repeats itself, is sent back", () => {
  const week = (focus: string, ...tasks: string[]) => ({ focus, tasks });
  assert.equal(
    planFault([week("Essay structure", "Write one Task 2 essay"), week("Maps", "Sit the Listening paper")], ["Writing", "Listening"]),
    null,
  );
  assert.match(planFault([week("Fluency", "Record a Part 2 answer")], ["Listening", "Speaking"])!, /never practises Listening,/);
  assert.match(planFault([week("Speaking", "Part 1"), week("speaking ", "Part 2")], [])!, /same focus/);
});

test("a plan opens with the chosen papers, and its titles keep their word", () => {
  const first = { focus: "Skimming", tasks: ["Sit a Reading paper", "Sit a Listening paper", "Learn ten words"] };
  assert.match(planFault([first], [], ["Writing"])!, /no task on Writing/);
  assert.equal(planFault([first], [], ["Listening"]), null);
  assert.deepEqual(chosenFirst(first, ["Listening"]).tasks, ["Sit a Listening paper", "Sit a Reading paper", "Learn ten words"]);
  assert.match(planFault([{ focus: "Speaking fluency", tasks: ["Sit a Reading paper"] }], [])!, /no Speaking task/);
  assert.equal(withoutPaperNumbers("Do a Listening paper 1, then Speaking Part 2."), "Do a Listening paper, then Speaking Part 2.");
});

test("the next task is the first one left that is done on a paper", () => {
  const plan = parsePlan({
    weekly_plans: [{ focus: "a", tasks: ["Sit a Reading paper", "Learn ten words", "Write a Task 2 essay"] }],
    mock_schedule: [],
    mentor_advice: "",
    completed_tasks: ["1-0"],
  })!;
  assert.deepEqual(nextTask(plan), {
    name: "Writing Task 2",
    label: "Write a Task 2 essay",
    href: "/writing?task=task2",
    paper: "Writing",
  });
  assert.equal(nextTask({ ...plan, completed_tasks: ["1-0", "1-2"] }), null);
});

test("a short or off-topic essay is held down, and told why", () => {
  const reply = {
    answers_question: "yes" as const,
    task_response: 7,
    coherence_cohesion: 7,
    lexical_resource: 7,
    grammatical_range_accuracy: 7,
    feedback_json: { corrections: [], vocabulary_suggestions: [], improved_essay: "", improvements: ["Vary your verbs."] },
  };
  assert.equal(limitMark(reply, "task2", 250).task_response, 7);
  const short = limitMark(reply, "task2", 80);
  assert.deepEqual([short.task_response, short.lexical_resource], [3, 5]);
  assert.match(short.feedback_json.improvements[0], /at least 250 words. This has 80/);
  const strayed = limitMark({ ...reply, answers_question: "no" }, "task2", 260);
  assert.deepEqual([strayed.task_response, strayed.lexical_resource], [3, 7]);
  assert.ok(!("answers_question" in strayed));
});

test("each change has its own number, and one nobody explains is left out", () => {
  const essay = "My cousin and she found work very quick.";
  const fix = (explanation: string) => [
    { original: "and she found work very quick", correction: "and found work very quickly", explanation },
  ];
  const shown = (explanation: string) =>
    applyCorrections(essay, fix(explanation)).pieces.flatMap((piece) => (typeof piece === "string" ? [] : [piece.parts]));
  assert.deepEqual(shown("‘Quick’ is an adjective; the verb needs ‘quickly’."), [[{ from: "quick", to: "quickly" }]]);
  assert.equal(shown("Mind the grammar.").length, 2);
  assert.equal(marked("I asked what is the reason", ["what is the reason", "what the reason is"]).text.match(/\*/g)!.length, 1);
});

test("a full stop the marker drops, or doubles, is left alone", () => {
  assert.equal(marked("It was same in the start. Then", ["in the start.", "at the start"]).text, "It was same [in>at]* the start. Then");
  assert.equal(marked("It was so in 2015. Then", ["in 2015", "by 2015."]).text, "It was so [in>by]* 2015. Then");
  assert.equal(marked("At the start. Then", ["the start.", "the start"]).text, "At the start. Then");
});

test("long corrections are placed at once, and never lose the learner's words", () => {
  const vocabulary = "the government should, provide more; recycling bins. because people is “throwing” away\nplastic (every) day".split(
    " ",
  );
  let seed = 7;
  const random = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
  const began = Date.now();
  for (let run = 0; run < 300; run++) {
    const text = Array.from({ length: 150 }, () => vocabulary[random(vocabulary.length)]);
    const corrections = Array.from({ length: 6 }, () => {
      const start = random(100);
      const quoted = text.slice(start, start + 1 + random(40));
      const fixed = quoted.flatMap((word) => [[word], [word], [word], [], [`${word}s`], [word, "extra"]][random(6)]);
      return { original: quoted.join(" "), correction: fixed.join(" "), explanation: ["", "‘people’ is plural"][random(2)] };
    });
    const { pieces } = applyCorrections(text.join(" "), corrections);
    const kept = pieces.map((piece) =>
      typeof piece === "string" ? piece : piece.parts.map((part) => (typeof part === "string" ? part : part.from)).join(" "),
    );
    assert.equal(kept.join("").replace(/\s+/g, ""), text.join("").replace(/\s+/g, ""));
  }
  assert.ok(Date.now() - began < 5000);
});

test("a gap is said in words", () => {
  assert.deepEqual([0.5, 1, 1.5, 4.5].map(gapInWords), ["Half a band", "One band", "One and a half bands", "Four and a half bands"]);
});
