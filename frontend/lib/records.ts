import "server-only";
import { notFound } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Module } from "./bands";
import { requireUser } from "./supabase-server";

export type AttemptRecord = {
  module: Module;
  title: string;
  /** Marks out of the total, for the papers that have them. */
  rawScore: string | null;
  band: number;
  date: string;
  /** The page that shows this attempt marked. */
  href: string;
};

type Row = { id: string; band_score: number; created_at: string };
type TestRow = Row & { test_title: string; score: number; total_questions: number };

/** All of the signed-in user's marked attempts, newest first. */
export async function loadRecords(supabase: SupabaseClient): Promise<AttemptRecord[]> {
  const load = async <T extends Row>(
    table: string,
    module: Module,
    columns: string,
    describe: (row: T) => { title: string; rawScore?: string },
  ): Promise<AttemptRecord[]> => {
    const { data, error } = await supabase
      .from(table)
      .select(`id, band_score, created_at, ${columns}`)
      .order("created_at", { ascending: false })
      .overrideTypes<T[], { merge: false }>();
    if (error) throw error;
    return data.map((row) => ({
      module,
      rawScore: null,
      ...describe(row),
      band: row.band_score,
      date: row.created_at,
      href: `/${module.toLowerCase()}/${row.id}`,
    }));
  };

  const describeTest = (row: TestRow) => ({ title: row.test_title, rawScore: `${row.score}/${row.total_questions}` });
  const records = await Promise.all([
    load<Row & { task_type: string }>("writing_submissions", "Writing", "task_type", (row) => ({
      title: row.task_type === "task1" ? "Writing Task 1" : "Writing Task 2",
    })),
    load<Row & { part: number | null }>("speaking_submissions", "Speaking", "part", (row) => ({
      title: row.part ? `Speaking Part ${row.part}` : "Full speaking interview",
    })),
    load<TestRow>("reading_attempts", "Reading", "test_title, score, total_questions", describeTest),
    load<TestRow>("listening_attempts", "Listening", "test_title, score, total_questions", describeTest),
  ]);
  return records.flat().sort((a, b) => b.date.localeCompare(a.date));
}

/** One of the signed-in user's saved attempts; the not-found page when there is no such attempt. */
export async function loadAttempt<T>(table: string, id: string): Promise<T> {
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from(table).select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) notFound();
  return data;
}

/** The learner's target band, or null before they have set one. */
export async function loadTarget(): Promise<number | null> {
  const { user, supabase } = await requireUser();
  const { data, error } = await supabase.from("profiles").select("target_band").eq("id", user.id).maybeSingle();
  if (error) throw error;
  return data?.target_band ?? null;
}

/** The highest band the learner has reached in writing, whichever the task. */
export async function loadBestEssay(): Promise<number | null> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("writing_submissions")
    .select("band_score")
    .order("band_score", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data?.band_score ?? null;
}

/** The highest band on each paper the learner has sat in one module, by the paper's title. */
export async function loadBest(table: "reading_attempts" | "listening_attempts"): Promise<Record<string, number>> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from(table).select("test_title, band_score").order("band_score");
  if (error) throw error;
  return Object.fromEntries(data.map(({ test_title, band_score }) => [test_title, band_score]));
}
