import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/supabase-server";

export type ChatSession = { id: string; title: string; updated_at: string };

/** The signed-in user's conversations, latest first. */
export const loadSessions = cache(async (): Promise<ChatSession[]> => {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("chat_sessions")
    .select("id, title, updated_at")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return data;
});
