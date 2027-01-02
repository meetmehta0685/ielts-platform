import { requireUser } from "@/lib/supabase-server";
import { Conversation } from "./conversation";
import { SessionList } from "./session-list";
import { loadSessions } from "./sessions";

export default async function NewChatPage() {
  await requireUser();
  const sessions = await loadSessions();
  const id = crypto.randomUUID();
  return (
    <Conversation
      // A new id each time, so "New" clears an unsaved conversation that is already open.
      key={id}
      id={id}
      recent={
        sessions.length > 0 && (
          <section className="mt-10 lg:hidden">
            <h2 className="label mb-1">Asked before</h2>
            <div className="-mx-5">
              <SessionList sessions={sessions} />
            </div>
          </section>
        )
      }
    />
  );
}
