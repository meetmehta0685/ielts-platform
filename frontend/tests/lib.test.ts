import assert from "node:assert/strict";
import { test } from "node:test";
import { overallBand, rawScoreToBand } from "../lib/bands.ts";
import { answerLabel, grade, type KeyedQuestion, type Question } from "../lib/exam.ts";
import { applyCorrections, withOverallBand } from "../lib/marking.ts";
import { parsePlan, planProgress } from "../lib/plan.ts";
import { cleanTranscript } from "../lib/transcript.ts";
import { safePath } from "../lib/utils.ts";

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

test("corrections are set into the essay in order, skipping overlaps and misquotes", () => {
  const fix = (original: string) => ({ original, correction: "x", explanation: "" });
  const [a, b, overlapping, missing, empty] = ["He go", "they was", "go home", "not there", ""].map(fix);
  assert.deepEqual(applyCorrections("He go home but they was out.", [b, a, overlapping, missing, empty]), [
    "",
    a,
    " home but ",
    b,
    " out.",
  ]);
});

test("corrections match whole words, whatever punctuation they quote", () => {
  const go = { original: "go", correction: "goes", explanation: "" };
  assert.deepEqual(applyCorrections("A good friend, he go home.", [go]), ["A good friend, he ", go, " home."]);
  const comma = { original: ", he (she)", correction: "", explanation: "" };
  assert.deepEqual(applyCorrections("Home, he (she) said", [comma]), ["Home", comma, " said"]);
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
