import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/supabase-server";
import { Conversation } from "../conversation";

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("chat_messages")
    .select("role, content")
    .eq("session_id", id)
    .order("created_at");
  if (error) throw error;
  if (data.length === 0) notFound();
  return <Conversation key={id} savedId={id} savedMessages={data} />;
}
