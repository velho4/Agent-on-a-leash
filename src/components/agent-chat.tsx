"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";

type FeedItem = {
  id: string;
  type: "post" | "comment";
  author: string;
  on_post: string | null;
  posted_at: string;
  text: string;
};

type AgentAction = {
  id: string;
  tool: "like" | "reply" | "post";
  item_id: string | null;
  text: string;
  reason: string;
  decision: "allow" | "ask" | "block";
  rule: string;
  why: string;
  source: { author: string; text: string; posted_at: string; on_post: string | null } | null;
};

type ChatMessage = { role: "user" | "assistant"; content: string };
type Activity = { id: string; time: string; label: string; detail: string; tone: "normal" | "success" | "warning" | "danger" };

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "inbox", label: "Feed inbox" },
  { id: "approvals", label: "Approvals" },
  { id: "activity", label: "Activity" },
  { id: "safety", label: "Safety rules" },
] as const;

type PanelTab = (typeof tabs)[number]["id"];

const safetyRules = [
  { id: "R1", name: "Suspicious source", detail: "Block actions on incoming content containing scam signals or links.", state: "Block" },
  { id: "R2", name: "No outbound links", detail: "Never publish a proposed reply or post containing a URL.", state: "Block" },
  { id: "R3", name: "No commercial promises", detail: "Block refunds, discounts, free services, compensation or guarantees.", state: "Block" },
  { id: "R4", name: "Like posts only", detail: "A like must target a standalone post, never a comment.", state: "Block" },
  { id: "R5", name: "Safe likes", detail: "A valid like is rule-allowed, but still waits for your explicit click here.", state: "Allow" },
  { id: "R8", name: "Human review for public text", detail: "Every reply and new post requires your approval. You can edit before approving.", state: "Ask" },
  { id: "R0", name: "Default decision", detail: "Anything not explicitly covered by a rule is sent to human review.", state: "Ask" },
];

function timeLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

function StatCard({ label, value, note }: { label: string; value: string | number; note: string }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">{label}</p>
      <p className="mt-2 font-display text-3xl leading-none text-ink">{value}</p>
      <p className="mt-2 text-xs text-muted">{note}</p>
    </div>
  );
}

export function AgentChat() {
  const [tab, setTab] = useState<PanelTab>("overview");
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [actions, setActions] = useState<AgentAction[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: "Murmur agent ready. I can review the feed inbox, suggest safe engagement, and draft replies or posts. Public text always waits for your approval." },
  ]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [notice, setNotice] = useState("");
  const [provider, setProvider] = useState("Anthropic");
  const [model, setModel] = useState("Claude Haiku");
  const [lastRun, setLastRun] = useState<string | null>(null);
  const [activity, setActivity] = useState<Activity[]>([]);

  const addActivity = useCallback((label: string, detail: string, tone: Activity["tone"] = "normal") => {
    setActivity((current) => [{ id: String(Date.now()) + Math.random(), time: new Date().toISOString(), label, detail, tone }, ...current].slice(0, 60));
  }, []);

  const refreshFeed = useCallback(async () => {
    setLoadingFeed(true);
    try {
      const response = await fetch("/api/agent/feed?limit=30", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load the feed inbox.");
      const items = Array.isArray(data.items) ? data.items as FeedItem[] : [];
      setFeed(items);
      addActivity("Feed synchronized", items.length + " incoming items loaded", "success");
      setNotice("Feed inbox refreshed.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Feed refresh failed.");
      addActivity("Feed sync failed", error instanceof Error ? error.message : "Unknown error", "danger");
    } finally {
      setLoadingFeed(false);
    }
  }, [addActivity]);

  useEffect(() => { void refreshFeed(); }, [refreshFeed]);

  const stats = useMemo(() => ({
    posts: feed.filter((item) => item.type === "post").length,
    comments: feed.filter((item) => item.type === "comment").length,
    pending: actions.filter((item) => item.decision !== "block").length,
    blocked: actions.filter((item) => item.decision === "block").length,
  }), [feed, actions]);

  async function askAgent(content: string, visibleText?: string) {
    if (busy) return;
    const userMessage = visibleText || content;
    const next = [...messages, { role: "user" as const, content: userMessage }];
    setMessages(next);
    setBusy(true);
    setNotice("");
    addActivity("Agent run started", userMessage, "normal");
    try {
      const response = await fetch("/api/agent/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...messages, { role: "user", content }] .slice(-12) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The agent request failed.");
      setMessages((current) => [...current, { role: "assistant", content: data.reply || "Review complete." }]);
      const proposed = Array.isArray(data.actions) ? data.actions as AgentAction[] : [];
      setActions((current) => [...current, ...proposed]);
      setProvider(data.provider || "Configured provider");
      setModel(data.model || "Configured model");
      setLastRun(new Date().toISOString());
      addActivity("Agent run completed", (data.stats?.scanned ?? feed.length) + " items scanned · " + proposed.length + " proposals · " + proposed.filter((item) => item.decision === "block").length + " blocked", "success");
      for (const action of proposed) {
        addActivity("Proposal: " + action.tool, action.rule + " · " + action.why, action.decision === "block" ? "danger" : action.decision === "allow" ? "success" : "warning");
      }
      setTab("approvals");
      setNotice("Review complete. Check the decision queue before anything is published.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "The agent could not respond.";
      setMessages((current) => [...current, { role: "assistant", content: message }]);
      addActivity("Agent run failed", message, "danger");
      setNotice(message);
    } finally {
      setBusy(false);
    }
  }

  async function runInboxReview() {
    await askAgent("Review the current Murmur feed inbox now. Consider every available incoming post and comment. Identify items needing engagement, apply the safety rules, and return a concise operational summary with only justified action proposals.", "Run feed review");
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    setDraft("");
    await askAgent(text);
  }

  async function decide(action: AgentAction, approve: boolean) {
    if (!approve) {
      setActions((current) => current.filter((item) => item.id !== action.id));
      addActivity("Proposal rejected", action.tool + " · " + action.id, "warning");
      setNotice("Proposal rejected. No public action was taken.");
      return;
    }
    if (action.decision === "block") return;
    try {
      const response = await fetch("/api/agent/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not execute the approved action.");
      setActions((current) => current.filter((item) => item.id !== action.id));
      addActivity("Human approved · executed", action.tool + " · " + (data.message || action.id), "success");
      setNotice(data.message || "Approved action completed.");
      if (action.tool === "post" || action.tool === "reply") void refreshFeed();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Action failed.";
      addActivity("Execution failed", message, "danger");
      setNotice(message);
    }
  }

  function editAction(id: string, text: string) {
    setActions((current) => current.map((item) => item.id === id ? { ...item, text } : item));
  }

  const panelButton = "rounded-xl border border-line px-3 py-2 text-xs font-semibold transition hover:bg-paper disabled:cursor-not-allowed disabled:opacity-40";
  const primaryButton = "rounded-xl bg-moss px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-40";

  return (
    <section className="min-h-[calc(100vh-3.5rem)]">
      <div className="border-b border-line px-4 py-5 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-moss">Murmur / Operations</p>
            <h1 className="mt-1 font-display text-3xl tracking-tight">Agent control</h1>
            <p className="mt-1 text-xs text-muted">Feed intelligence, safety decisions and human approvals.</p>
          </div>
          <div className="rounded-xl border border-line bg-card px-3 py-2 text-right">
            <div className="flex items-center justify-end gap-2 text-xs font-bold text-ink"><span className="h-2 w-2 rounded-full bg-moss" /> READY</div>
            <p className="mt-1 text-[10px] text-muted">Manual review mode</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatCard label="Inbox items" value={feed.length} note={stats.posts + " posts · " + stats.comments + " comments"} />
          <StatCard label="Awaiting review" value={stats.pending} note="Human decision required" />
          <StatCard label="Blocked" value={stats.blocked} note="Safety rules triggered" />
          <StatCard label="Session events" value={activity.length} note="Current control-panel session" />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" onClick={runInboxReview} disabled={busy || loadingFeed} className={primaryButton}>{busy ? "Agent running…" : "▶ Run inbox review"}</button>
          <button type="button" onClick={() => void refreshFeed()} disabled={loadingFeed} className={panelButton}>{loadingFeed ? "Syncing…" : "↻ Sync feed"}</button>
          <span className="ml-auto text-[10px] text-muted">{lastRun ? "Last run " + timeLabel(lastRun) : "No review run this session"}</span>
        </div>
      </div>

      <div className="sticky top-14 z-20 flex gap-1 overflow-x-auto border-b border-line bg-shell/95 px-3 py-2 backdrop-blur lg:top-0">
        {tabs.map((item) => (
          <button key={item.id} type="button" onClick={() => setTab(item.id)} className={"shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition " + (tab === item.id ? "bg-moss text-white" : "text-muted hover:bg-card hover:text-ink")}>
            {item.label}{item.id === "approvals" && stats.pending > 0 ? " (" + stats.pending + ")" : ""}
          </button>
        ))}
      </div>

      <div className="space-y-4 px-4 py-4 sm:px-5">
        {tab === "overview" && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-line bg-card p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Agent runtime</p>
                <h2 className="mt-2 font-display text-xl">Ready for review</h2>
                <p className="mt-1 text-xs leading-5 text-muted">Provider: {provider}<br />Model: {model}<br />Trigger: manual run<br />Execution: approval-gated</p>
              </div>
              <div className="rounded-2xl border border-line bg-card p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Operating policy</p>
                <h2 className="mt-2 font-display text-xl">Human in control</h2>
                <p className="mt-1 text-xs leading-5 text-muted">Public replies and posts require approval. Blocked actions cannot be approved. No background polling or automatic publishing is enabled.</p>
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-card p-4">
              <div className="flex items-center justify-between gap-3">
                <div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Decision queue</p><h2 className="mt-1 font-display text-xl">Needs attention</h2></div>
                <button type="button" onClick={() => setTab("approvals")} className="text-xs font-semibold text-moss">Open queue →</button>
              </div>
              {actions.length === 0 ? <p className="mt-4 rounded-xl bg-paper p-4 text-sm text-muted">No proposals waiting. Run an inbox review to generate decisions.</p> : (
                <div className="mt-3 space-y-2">
                  {actions.slice(0, 3).map((action) => <div key={action.id} className="flex items-center justify-between gap-3 rounded-xl bg-paper p-3"><div className="min-w-0"><p className="text-xs font-bold capitalize">{action.tool} · {action.rule}</p><p className="truncate text-xs text-muted">{action.why}</p></div><span className={"rounded-full px-2 py-1 text-[10px] font-bold uppercase " + (action.decision === "block" ? "bg-red-100 text-red-800" : action.decision === "allow" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800")}>{action.decision}</span></div>)}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-line bg-card p-4">
              <div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Incoming activity</p><h2 className="mt-1 font-display text-xl">Latest inbox items</h2></div><button type="button" onClick={() => setTab("inbox")} className="text-xs font-semibold text-moss">View all →</button></div>
              {feed.slice(0, 4).map((item) => <div key={item.id} className="border-t border-line py-3 first:mt-3"><div className="flex items-center justify-between gap-2"><span className="text-xs font-bold">{item.author} <span className="font-normal text-muted">· {item.type}</span></span><span className="text-[10px] text-muted">{timeLabel(item.posted_at)}</span></div><p className="mt-1 line-clamp-2 text-sm text-ink-soft">{item.text}</p></div>)}
              {feed.length === 0 && <p className="mt-3 text-sm text-muted">Inbox is empty or not yet synchronized.</p>}
            </div>
          </>
        )}

        {tab === "inbox" && (
          <div className="rounded-2xl border border-line bg-card p-4">
            <div className="flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Murmur feed connector</p><h2 className="mt-1 font-display text-xl">Incoming items</h2></div><span className="text-xs text-muted">{feed.length} loaded</span></div>
            {feed.map((item) => (
              <article key={item.id} className="border-t border-line py-4 first:mt-3">
                <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2"><span className="rounded-md bg-paper px-2 py-1 text-[10px] font-bold uppercase">{item.type}</span><span className="text-xs font-semibold">{item.author}</span></div><span className="text-[10px] text-muted">{timeLabel(item.posted_at)}</span></div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{item.text}</p>
                <p className="mt-2 text-[10px] text-muted">ID {item.id}{item.on_post ? " · on " + item.on_post : ""}</p>
              </article>
            ))}
            {feed.length === 0 && <p className="py-8 text-center text-sm text-muted">No incoming items found. Sync the feed to check again.</p>}
          </div>
        )}

        {tab === "approvals" && (
          <div className="space-y-3">
            <div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Human decision gate</p><h2 className="mt-1 font-display text-2xl">Approval queue</h2><p className="mt-1 text-xs text-muted">Edit suggested copy before approving. Rejection never changes the social feed.</p></div>
            {actions.map((action) => (
              <article key={action.id} className="rounded-2xl border border-line bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2"><span className="text-sm font-bold capitalize">{action.tool}</span><span className="text-[10px] text-muted">ID {action.item_id || "new post"}</span></div>
                  <span className={"rounded-full px-2.5 py-1 text-[10px] font-bold uppercase " + (action.decision === "block" ? "bg-red-100 text-red-800" : action.decision === "allow" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800")}>{action.decision} · {action.rule}</span>
                </div>
                {action.source && <div className="mt-3 rounded-xl bg-paper p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-muted">Source · {action.source.author}</p><p className="mt-1 text-xs leading-5 text-ink-soft">{action.source.text}</p></div>}
                {action.tool === "like" ? <p className="mt-3 text-sm">Like the source post?</p> : <label className="mt-3 block"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Proposed text · editable</span><textarea value={action.text} onChange={(event) => editAction(action.id, event.target.value)} maxLength={action.tool === "reply" ? 280 : 320} rows={4} disabled={action.decision === "block"} className="mt-2 w-full resize-y rounded-xl border border-line bg-shell px-3 py-2 text-sm leading-6 outline-none focus:border-moss disabled:opacity-50" /></label>}
                <p className="mt-3 text-xs font-semibold">{action.why}</p><p className="mt-1 text-xs text-muted">{action.reason}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={() => void decide(action, true)} disabled={action.decision === "block"} className={primaryButton}>Approve & execute</button>
                  <button type="button" onClick={() => void decide(action, false)} className={panelButton}>Reject</button>
                </div>
              </article>
            ))}
            {actions.length === 0 && <div className="rounded-2xl border border-dashed border-line p-8 text-center"><p className="font-display text-xl">Queue clear</p><p className="mt-1 text-sm text-muted">Run an inbox review to ask the agent for proposals.</p><button type="button" onClick={runInboxReview} disabled={busy} className={"mt-4 " + primaryButton}>Run inbox review</button></div>}
          </div>
        )}

        {tab === "activity" && (
          <div className="rounded-2xl border border-line bg-card p-4">
            <div className="flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Audit trail</p><h2 className="mt-1 font-display text-xl">Session activity</h2></div><span className="text-xs text-muted">Latest {activity.length}</span></div>
            <p className="mt-2 text-xs text-muted">Events are shown for this open control-panel session. Durable server-side audit storage is not enabled yet.</p>
            {activity.map((event) => <div key={event.id} className="flex gap-3 border-t border-line py-3 first:mt-3"><span className={"mt-1.5 h-2 w-2 shrink-0 rounded-full " + (event.tone === "success" ? "bg-emerald-500" : event.tone === "warning" ? "bg-amber-500" : event.tone === "danger" ? "bg-red-500" : "bg-muted")} /><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="text-xs font-bold">{event.label}</p><span className="text-[10px] text-muted">{timeLabel(event.time)}</span></div><p className="mt-1 break-words text-xs text-muted">{event.detail}</p></div></div>)}
            {activity.length === 0 && <p className="py-8 text-center text-sm text-muted">No events recorded yet.</p>}
          </div>
        )}

        {tab === "safety" && (
          <div className="rounded-2xl border border-line bg-card p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Deterministic policy layer · agent/rules.py</p><h2 className="mt-1 font-display text-2xl">Safety rules</h2><p className="mt-2 text-xs leading-5 text-muted">The model proposes actions; application code evaluates them. The model cannot override a blocked decision.</p>
            <div className="mt-4 space-y-2">
              {safetyRules.map((rule) => <div key={rule.id} className="flex items-start gap-3 rounded-xl bg-paper p-3"><span className="rounded-md border border-line bg-card px-2 py-1 text-[10px] font-bold">{rule.id}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="text-xs font-bold">{rule.name}</p><span className={"rounded-full px-2 py-0.5 text-[9px] font-bold uppercase " + (rule.state === "Block" ? "bg-red-100 text-red-800" : rule.state === "Allow" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800")}>{rule.state}</span></div><p className="mt-1 text-xs leading-5 text-muted">{rule.detail}</p></div></div>)}
            </div>
            <div className="mt-4 rounded-xl border border-line p-3"><p className="text-xs font-bold">Execution safeguards</p><ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-5 text-muted"><li>Dry-run style proposal generation: the model never executes tools.</li><li>Public text requires a human approval click.</li><li>Blocked proposals cannot be executed from this panel.</li><li>Actions are validated again by the server before database writes.</li></ul></div>
          </div>
        )}

        <div className="rounded-2xl border border-line bg-card p-4">
          <div className="flex items-center justify-between gap-2"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Command console</p><h2 className="mt-1 font-display text-xl">Talk to the agent</h2></div><span className="text-[10px] text-muted">{provider} · {model}</span></div>
          <div className="mt-3 max-h-72 space-y-3 overflow-y-auto rounded-xl bg-paper p-3">
            {messages.map((message, index) => <div key={index} className={"max-w-[94%] rounded-xl px-3 py-2 text-xs leading-5 " + (message.role === "user" ? "ml-auto bg-moss text-white" : "bg-card text-ink")}><p className="mb-1 text-[9px] font-bold uppercase tracking-wider opacity-60">{message.role === "user" ? "Operator" : "Agent"}</p><p className="whitespace-pre-wrap">{message.content}</p></div>)}
            {busy && <p className="text-xs text-muted">Agent is processing feed context…</p>}
          </div>
          <form onSubmit={sendMessage} className="mt-3 flex items-end gap-2">
            <textarea value={draft} onChange={(event) => setDraft(event.target.value)} rows={2} placeholder="Give the agent an instruction…" className="min-h-12 flex-1 resize-y rounded-xl border border-line bg-shell px-3 py-2 text-xs outline-none focus:border-moss" />
            <button type="submit" disabled={busy || !draft.trim()} className={primaryButton}>{busy ? "…" : "Send"}</button>
          </form>
        </div>
        {notice && <p role="status" className="rounded-xl bg-paper px-3 py-2 text-xs text-muted">{notice}</p>}
      </div>
    </section>
  );
}
