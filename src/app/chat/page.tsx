import { AppShell } from "@/components/app-shell";
import { AgentChat } from "@/components/agent-chat";
import { getShellData } from "@/lib/page-data";

export const dynamic = "force-dynamic";

export default async function ChatPage() {
  const shell = await getShellData();
  return (
    <AppShell {...shell} showRail={false}>
      <AgentChat />
    </AppShell>
  );
}
