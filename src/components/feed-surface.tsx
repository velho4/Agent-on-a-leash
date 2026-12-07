"use client";

import { useState } from "react";
import Link from "next/link";
import { Composer } from "@/components/composer";
import { PostCard } from "@/components/post-card";
import { SparkIcon } from "@/components/icons";
import { useToast } from "@/components/toast";
import type {
  FeedPage,
  FeedPost,
  FeedPostPatch,
  FeedScope,
  PublicUser,
} from "@/lib/types";

type EmptyState = {
  title: string;
  copy: string;
  cta?: { href: string; label: string };
};

type FeedSurfaceProps = {
  viewer: PublicUser;
  initialPosts: FeedPost[];
  initialCursor: number | null;
  scope?: FeedScope;
  authorHandle?: string;
  topic?: string;
  query?: string;
  showComposer?: boolean;
  emptyState?: EmptyState;
};

export function FeedSurface({
  viewer,
  initialPosts,
  initialCursor,
  scope = "for-you",
  authorHandle,
  topic,
  query,
  showComposer = true,
  emptyState,
}: FeedSurfaceProps) {
  const [posts, setPosts] = useState<FeedPost[]>(initialPosts);
  const [cursor, setCursor] = useState<number | null>(initialCursor);
  const [loading, setLoading] = useState(false);
  const [newIds, setNewIds] = useState<number[]>([]);
  const toast = useToast();

  function handleCreated(post: FeedPost) {
    setPosts((previous) => [post, ...previous]);
    setNewIds((previous) => [...previous, post.id]);
    window.setTimeout(() => {
      setNewIds((previous) => previous.filter((id) => id !== post.id));
    }, 4000);
  }

  function handleChange(id: number, patch: FeedPostPatch, confirmed = false) {
    setPosts((previous) => {
      if (scope === "bookmarks" && confirmed && patch.bookmarked === false) {
        return previous.filter((post) => post.id !== id);
      }
      return previous.map((post) => (post.id === id ? { ...post, ...patch } : post));
    });
  }

  async function loadMore() {
    if (!cursor || loading) return;
    setLoading(true);
    const params = new URLSearchParams({ cursor: String(cursor), limit: "10" });
    if (scope) params.set("scope", scope);
    if (authorHandle) params.set("author", authorHandle);
    if (topic) params.set("topic", topic);
    if (query) params.set("q", query);

    try {
      const response = await fetch(`/api/posts?${params.toString()}`);
      if (!response.ok) throw new Error("bad response");
      const data = (await response.json()) as FeedPage;
      setPosts((previous) => {
        const seen = new Set(previous.map((post) => post.id));
        return [...previous, ...data.items.filter((post) => !seen.has(post.id))];
      });
      setCursor(data.nextCursor);
    } catch {
      toast("Could not load more posts.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      {showComposer && <Composer viewer={viewer} onCreated={handleCreated} />}

      {posts.map((post, index) => (
        <div
          key={post.id}
          className={
            newIds.includes(post.id)
              ? "relative bg-moss-soft/25 transition-colors duration-1000"
              : undefined
          }
        >
          <PostCard post={post} viewer={viewer} onChange={handleChange} index={index} />
        </div>
      ))}

      {posts.length === 0 && (
        <div className="px-6 py-14 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-line bg-card text-moss">
            <SparkIcon size={20} />
          </div>
          <h2 className="mt-4 font-display text-[21px] tracking-[-0.01em] text-ink">
            {emptyState?.title ?? "Nothing here yet."}
          </h2>
          <p className="mx-auto mt-1.5 max-w-[300px] text-[13px] leading-relaxed text-muted">
            {emptyState?.copy ?? "Post something, or follow a few people to fill this space."}
          </p>
          {emptyState?.cta && (
            <Link
              href={emptyState.cta.href}
              className="mt-5 inline-flex h-9 items-center rounded-full border border-line-strong bg-card px-4 text-[12.5px] font-semibold text-ink transition hover:border-moss/40 hover:text-moss"
            >
              {emptyState.cta.label}
            </Link>
          )}
        </div>
      )}

      {posts.length > 0 && (
        <div className="px-4 py-5 sm:px-5">
          {cursor ? (
            <button
              type="button"
              onClick={() => void loadMore()}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-line bg-card py-2.5 text-[12.5px] font-semibold text-ink-soft transition hover:border-moss/30 hover:bg-moss-soft/50 hover:text-moss disabled:opacity-60"
            >
              {loading && (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-line-strong border-t-moss" />
              )}
              {loading ? "Gathering posts…" : "Load more from the feed"}
            </button>
          ) : (
            <p className="flex items-center justify-center gap-1.5 text-[11.5px] text-muted">
              <SparkIcon size={12} className="text-clay" />
              You&apos;re all caught up — that&apos;s {posts.length} {posts.length === 1 ? "post" : "posts"}.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
