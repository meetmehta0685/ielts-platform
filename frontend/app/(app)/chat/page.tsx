import { PageTitle } from "@/components/page";
import { displayName, requireUser } from "@/lib/supabase-server";
import { Conversation } from "./conversation";
import { SessionList } from "./session-list";
import { loadSessions } from "./sessions";

export default async function NewChatPage() {
  const { user } = await requireUser();
  const sessions = await loadSessions();
  const id = crypto.randomUUID();
  return (
    <Conversation
      // A new id each time, so "New" clears an unsaved conversation that is already open.
      key={id}
      id={id}
      intro={
        <PageTitle
          title={`What's your question, ${displayName(user).split(" ")[0]}?`}
          lead="Ask about a band descriptor, a Task 2 plan, a cue card or one tricky sentence."
        />
      }
      recent={
        sessions.length > 0 && (
          <section className="mt-10 lg:hidden">
            <h2 className="mb-2 text-[15px] font-semibold">Conversations</h2>
            <div className="-mx-3">
              <SessionList sessions={sessions} />
            </div>
          </section>
        )
      }
    />
  );
}
