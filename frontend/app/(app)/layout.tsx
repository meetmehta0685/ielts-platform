import { AppShell } from "@/components/app-shell";
import { TESTS } from "@/lib/tests";
import { displayName, requireUser } from "@/lib/supabase-server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireUser();
  const papers = [
    ...TESTS.listening.map(({ id, title }) => ({ id, title, module: "Listening" as const })),
    ...TESTS.reading.map(({ id, title }) => ({ id, title, module: "Reading" as const })),
  ];
  return (
    <AppShell name={displayName(user)} papers={papers}>
      {children}
    </AppShell>
  );
}
