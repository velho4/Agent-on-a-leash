"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, PlusIcon } from "@/components/icons";
import { useToast } from "@/components/toast";

type FollowButtonProps = {
  handle: string;
  initialFollowing: boolean;
  size?: "sm" | "md";
  onCountChange?: (following: boolean, followerCount: number) => void;
};

export function FollowButton({
  handle,
  initialFollowing,
  size = "sm",
  onCountChange,
}: FollowButtonProps) {
  const [following, setFollowing] = useState(initialFollowing);
  const [pending, setPending] = useState(false);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();

  async function toggle() {
    if (pending) return;
    const optimistic = !following;
    setFollowing(optimistic);
    setPending(true);
    try {
      const response = await fetch(`/api/users/${encodeURIComponent(handle)}/follow`, {
        method: "POST",
      });
      const data = (await response.json()) as {
        following?: boolean;
        followerCount?: number;
        error?: string;
      };
      if (!response.ok) {
        setFollowing(!optimistic);
        toast(data.error ?? "Could not update that follow.", "error");
        return;
      }
      const next = Boolean(data.following);
      setFollowing(next);
      onCountChange?.(next, Number(data.followerCount ?? 0));
      toast(
        next ? `Following @${handle}. Their posts now appear under Following.` : `Unfollowed @${handle}.`,
        next ? "success" : "default",
      );
      startTransition(() => router.refresh());
    } catch {
      setFollowing(!optimistic);
      toast("Network hiccup — try again.", "error");
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={following}
      aria-label={following ? `Unfollow ${handle}` : `Follow ${handle}`}
      className={`group inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-all active:scale-[0.97] disabled:opacity-60 ${
        size === "sm" ? "h-8 px-3 text-[12px]" : "h-10 px-5 text-sm"
      } ${
        following
          ? "border border-line-strong bg-card text-ink-soft hover:border-rose/40 hover:bg-rose/5 hover:text-rose"
          : "bg-ink text-shell hover:bg-moss"
      } ${pending ? "opacity-60" : ""}`}
    >
      {following ? (
        <>
          <CheckIcon size={size === "sm" ? 13 : 15} className="group-hover:hidden" />
          <span className="hidden group-hover:inline">Unfollow</span>
          <span className="group-hover:hidden">Following</span>
        </>
      ) : (
        <>
          <PlusIcon size={size === "sm" ? 13 : 15} />
          Follow
        </>
      )}
    </button>
  );
}
