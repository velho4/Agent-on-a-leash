"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { useToast } from "@/components/toast";
import { formatExact, formatRelative } from "@/lib/format";
import type { PublicUser, Reply } from "@/lib/types";

type ReplyThreadProps = {
  postId: number;
  viewer: PublicUser;
  onCountChange: (count: number) => void;
};

export function ReplyThread({ postId, viewer, onCountChange }: ReplyThreadProps) {
  const [items, setItems] = useState<Reply[] | null>(null);
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const toast = useToast();

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const response = await fetch(`/api/posts/${postId}/replies`);
        const data = (await response.json()) as { items?: Reply[] };
        if (alive) setItems(data.items ?? []);
      } catch {
        if (alive) setItems([]);
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [postId]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = body.trim();
    if (!trimmed || pending) return;
    setPending(true);
    try {
      const response = await fetch(`/api/posts/${postId}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: trimmed }),
      });
      const data = (await response.json()) as { reply?: Reply; error?: string };
      if (!response.ok || !data.reply) {
        toast(data.error ?? "Could not post that reply.", "error");
        return;
      }
      const next = [...(items ?? []), data.reply];
      setItems(next);
      onCountChange(next.length);
      setBody("");
    } catch {
      toast("Network hiccup — try again.", "error");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-3 rounded-2xl border border-line/80 bg-paper/50 p-3">
      {items === null ? (
        <div className="space-y-2 py-1">
          {[0, 1].map((row) => (
            <div key={row} className="flex items-center gap-2">
              <div className="skeleton h-7 w-7 rounded-full" />
              <div className="skeleton h-2.5 w-1/3 rounded-full" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="py-1 text-[12.5px] text-muted">
          No replies yet. Be the first to say something kind.
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((reply) => (
            <li key={reply.id} className="flex gap-2.5">
              {reply.author.handle === "anonymous" ? (
                <span className="mt-0.5 shrink-0">
                  <Avatar user={reply.author} size={28} />
                </span>
              ) : (
                <Link href={`/u/${reply.author.handle}`} className="mt-0.5 shrink-0">
                  <Avatar user={reply.author} size={28} />
                </Link>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-1.5">
                  {reply.author.handle === "anonymous" ? (
                    <span className="text-[12.5px] font-semibold text-ink">Anonymous</span>
                  ) : (
                    <Link
                      href={`/u/${reply.author.handle}`}
                      className="text-[12.5px] font-semibold text-ink hover:text-moss"
                    >
                      {reply.author.name}
                    </Link>
                  )}
                  {reply.author.handle !== "anonymous" && (
                    <span className="text-[11.5px] text-muted">@{reply.author.handle}</span>
                  )}
                  <time
                    dateTime={reply.createdAt}
                    title={formatExact(reply.createdAt)}
                    suppressHydrationWarning
                    className="text-[11px] text-muted"
                  >
                    · {formatRelative(reply.createdAt)}
                  </time>
                </div>
                <p className="mt-0.5 whitespace-pre-line text-[13.5px] leading-relaxed text-ink-soft">
                  {reply.body}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} className="mt-3 flex items-center gap-2 border-t border-line/70 pt-3">
        <Avatar user={viewer} size={28} />
        <input
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={280}
          placeholder="Add your reply…"
          aria-label="Write a reply"
          className="h-9 min-w-0 flex-1 rounded-full border border-line bg-card px-3.5 text-[13px] text-ink placeholder:text-muted focus:border-moss/40 focus:outline-none focus:ring-2 focus:ring-moss/15"
        />
        <button
          type="submit"
          disabled={!body.trim() || pending}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-moss px-3.5 text-[12px] font-semibold text-shell transition hover:bg-[#33492f] disabled:cursor-not-allowed disabled:bg-line-strong disabled:text-card"
        >
          {pending && (
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-shell/40 border-t-shell" />
          )}
          Reply
        </button>
      </form>
    </div>
  );
}
