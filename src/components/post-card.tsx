"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import {
  BookmarkIcon,
  HeartIcon,
  ReplyIcon,
  RepostIcon,
  ShareIcon,
} from "@/components/icons";
import { ReplyThread } from "@/components/reply-thread";
import { useToast } from "@/components/toast";
import { formatExact, formatRelative } from "@/lib/format";
import type { FeedPost, FeedPostPatch, PublicUser } from "@/lib/types";

type PostCardProps = {
  post: FeedPost;
  viewer: PublicUser;
  onChange: (id: number, patch: FeedPostPatch, confirmed?: boolean) => void;
  index?: number;
};

function linkify(body: string) {
  return body.split(/(#[A-Za-z0-9_]+)/g).map((chunk, index) =>
    /^#/.test(chunk) ? (
      <Link
        key={`${chunk}-${index}`}
        href={`/?topic=${encodeURIComponent(chunk.slice(1).toLowerCase())}`}
        className="font-medium text-moss underline decoration-moss/25 underline-offset-2 transition hover:decoration-moss"
      >
        {chunk}
      </Link>
    ) : (
      <span key={`text-${index}`}>{chunk}</span>
    ),
  );
}

type ActionProps = {
  icon: ReactNode;
  count: number;
  label: string;
  onClick: () => void;
  active?: boolean;
  activeClass: string;
  hoverClass: string;
  bump?: boolean;
  bumpKey?: number;
};

function Action({ icon, count, label, onClick, active, activeClass, hoverClass, bumpKey }: ActionProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={`group inline-flex items-center gap-1.5 rounded-full py-1 pl-1.5 pr-2 text-[12px] font-medium tabular-nums transition active:scale-95 ${
        active ? activeClass : "text-muted hover:text-ink"
      } ${hoverClass}`}
    >
      <span
        key={bumpKey ?? "static"}
        className={`grid place-items-center rounded-full p-1 ${
          typeof bumpKey === "number" && bumpKey > 0 ? "animate-pop" : ""
        }`}
      >
        {icon}
      </span>
      {count > 0 && <span className="-ml-0.5">{count}</span>}
    </button>
  );
}

export function PostCard({ post, viewer, onChange, index = 0 }: PostCardProps) {
  const [openReplies, setOpenReplies] = useState(false);
  const [busy, setBusy] = useState(false);
  const [likeBump, setLikeBump] = useState(0);
  const toast = useToast();

  async function engage(kind: "like" | "repost" | "bookmark") {
    if (busy) return;
    setBusy(true);
    if (kind === "like") setLikeBump((value) => value + 1);

    const optimistic: FeedPostPatch =
      kind === "like"
        ? { liked: !post.liked, likeCount: post.likeCount + (post.liked ? -1 : 1) }
        : kind === "repost"
          ? { reposted: !post.reposted, repostCount: post.repostCount + (post.reposted ? -1 : 1) }
          : {
              bookmarked: !post.bookmarked,
              bookmarkCount: post.bookmarkCount + (post.bookmarked ? -1 : 1),
            };

    const revert: FeedPostPatch =
      kind === "like"
        ? { liked: post.liked, likeCount: post.likeCount }
        : kind === "repost"
          ? { reposted: post.reposted, repostCount: post.repostCount }
          : { bookmarked: post.bookmarked, bookmarkCount: post.bookmarkCount };

    onChange(post.id, optimistic);

    try {
      const response = await fetch(`/api/posts/${post.id}/${kind}`, { method: "POST" });
      const data = (await response.json()) as { active?: boolean; count?: number; error?: string };
      if (!response.ok || typeof data.active !== "boolean") {
        onChange(post.id, revert);
        toast(data.error ?? "That action didn't stick.", "error");
        return;
      }

      if (kind === "like") {
        onChange(post.id, { liked: data.active, likeCount: Number(data.count ?? 0) }, true);
        toast(data.active ? "Liked." : "Like removed.");
      } else if (kind === "repost") {
        onChange(post.id, { reposted: data.active, repostCount: Number(data.count ?? 0) }, true);
        toast(data.active ? "Reposted to your orbit." : "Repost removed.");
      } else {
        onChange(post.id, { bookmarked: data.active, bookmarkCount: Number(data.count ?? 0) }, true);
        toast(
          data.active ? "Saved — find it under Saved." : "Removed from your saved posts.",
          data.active ? "success" : "default",
        );
      }
    } catch {
      onChange(post.id, revert);
      toast("Network hiccup — try again.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    const text = `${post.body}\n\n— @${post.author.handle} on Murmur`;
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied the post to your clipboard.", "success");
    } catch {
      toast("Copying isn't available in this browser.", "error");
    }
  }

  return (
    <article
      className="animate-fade-up group relative border-b border-line/70 px-4 py-4 transition-colors hover:bg-card/70 sm:px-5"
      style={{ animationDelay: `${Math.min(index, 7) * 45}ms` }}
      aria-label={`Post by ${post.author.name}`}
    >
      <div className="flex gap-3">
        <Link href={`/u/${post.author.handle}`} className="mt-0.5 shrink-0">
          <Avatar user={post.author} size={42} className="transition group-hover:ring-2 group-hover:ring-line" />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
              <Link
                href={`/u/${post.author.handle}`}
                className="max-w-full truncate text-[14px] font-semibold leading-tight text-ink hover:text-moss"
              >
                {post.author.name}
              </Link>
              <Link
                href={`/u/${post.author.handle}`}
                className="truncate text-[12.5px] text-muted hover:text-ink-soft"
              >
                @{post.author.handle}
              </Link>
              <span className="text-[12px] text-line-strong">·</span>
              <time
                dateTime={post.createdAt}
                title={formatExact(post.createdAt)}
                suppressHydrationWarning
                className="text-[12.5px] text-muted"
              >
                {formatRelative(post.createdAt)}
              </time>
            </div>
            {post.topic && (
              <Link
                href={`/?topic=${encodeURIComponent(post.topic)}`}
                className="ml-auto shrink-0 rounded-full border border-line bg-card px-2 py-0.5 text-[10.5px] font-medium text-ink-soft transition hover:border-moss/30 hover:bg-moss-soft hover:text-moss"
              >
                #{post.topic}
              </Link>
            )}
          </div>

          <p className="mt-1.5 whitespace-pre-line text-[15px] leading-[1.6] text-ink">
            {linkify(post.body)}
          </p>

          {post.imageUrl && (
            <figure className="mt-3 overflow-hidden rounded-2xl border border-line/80 bg-paper">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.imageUrl}
                alt={post.imageAlt ?? ""}
                loading="lazy"
                className="h-auto max-h-[380px] w-full object-cover transition duration-700 group-hover:scale-[1.015]"
              />
            </figure>
          )}

          <div className="mt-2.5 flex items-center justify-between gap-1">
            <div className="flex items-center gap-0.5 sm:gap-2">
              <Action
                icon={<ReplyIcon size={17} />}
                count={post.replyCount}
                label={openReplies ? "Hide replies" : "Show replies"}
                active={openReplies}
                activeClass="text-moss bg-moss-soft"
                hoverClass="hover:bg-moss-soft/70 hover:text-moss"
                onClick={() => setOpenReplies((value) => !value)}
              />
              <Action
                icon={<RepostIcon size={17} />}
                count={post.repostCount}
                label="Repost"
                active={post.reposted}
                activeClass="text-moss"
                hoverClass="hover:bg-moss-soft/70 hover:text-moss"
                onClick={() => void engage("repost")}
              />
              <Action
                icon={<HeartIcon size={17} filled={post.liked} />}
                count={post.likeCount}
                label={post.liked ? "Unlike" : "Like"}
                active={post.liked}
                activeClass="text-rose"
                hoverClass="hover:bg-rose/10 hover:text-rose"
                onClick={() => void engage("like")}
                bumpKey={likeBump}
              />
              <Action
                icon={<BookmarkIcon size={17} filled={post.bookmarked} />}
                count={post.bookmarkCount}
                label={post.bookmarked ? "Remove bookmark" : "Bookmark"}
                active={post.bookmarked}
                activeClass="text-honey"
                hoverClass="hover:bg-honey/10 hover:text-honey"
                onClick={() => void engage("bookmark")}
              />
            </div>

            <button
              type="button"
              onClick={() => void share()}
              aria-label="Copy post to clipboard"
              title="Copy post"
              className="grid h-7 w-7 place-items-center rounded-full text-muted transition hover:bg-card hover:text-ink"
            >
              <ShareIcon size={16} />
            </button>
          </div>

          {openReplies && (
            <ReplyThread
              postId={post.id}
              viewer={viewer}
              onCountChange={(count) => onChange(post.id, { replyCount: count })}
            />
          )}
        </div>
      </div>
    </article>
  );
}
