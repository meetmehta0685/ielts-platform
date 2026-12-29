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
    describe: (row: T) => { title: string; rawScore?: string }
  ): Promise<AttemptRecord[]> => {
    const { data, error } = await supabase
      .from(table)
      .select(`id, band_score, created_at, ${columns}`)
      .not("band_score", "is", null)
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
