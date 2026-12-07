"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { CloseIcon, RefreshIcon } from "@/components/icons";
import { FEED_TABS, type FeedScope } from "@/lib/types";

type FeedHeaderProps = {
  activeTab: FeedScope;
  topic?: string;
  pendingHint?: string;
};

const COPY: Record<FeedScope, { title: string; sub: string }> = {
  "for-you": { title: "Home", sub: "A small, chronological feed — newest first." },
  following: { title: "Following", sub: "Only the people you chose to hear from." },
  bookmarks: { title: "Saved", sub: "Kept for later, quietly." },
};

export function FeedHeader({ activeTab, topic }: FeedHeaderProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const copy = COPY[activeTab];

  return (
    <div className="sticky top-14 z-30 border-b border-line/80 bg-shell/90 backdrop-blur-md lg:top-0">
      <div className="flex items-start justify-between gap-3 px-4 pb-2 pt-4 sm:px-5">
        <div>
          <h1 className="font-display text-[25px] leading-none tracking-[-0.025em] text-ink">
            {copy.title}
          </h1>
          <p className="mt-1 text-[11.5px] text-muted">{copy.sub}</p>
        </div>
        <button
          type="button"
          onClick={() => startTransition(() => router.refresh())}
          aria-label="Refresh the feed"
          title="Refresh"
          className={`mt-0.5 grid h-8 w-8 place-items-center rounded-full border border-line bg-card text-ink-soft transition hover:border-moss/30 hover:text-moss ${
            pending ? "opacity-60" : ""
          }`}
        >
          <RefreshIcon size={15} className={pending ? "animate-spin" : ""} />
        </button>
      </div>

      {topic && (
        <div className="px-4 pb-2 sm:px-5">
          <Link
            href={activeTab === "for-you" ? "/" : `/?tab=${activeTab}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-moss/25 bg-moss-soft px-2.5 py-1 text-[11.5px] font-semibold text-moss transition hover:bg-moss hover:text-shell"
          >
            Filtering #{topic}
            <CloseIcon size={12} />
          </Link>
        </div>
      )}

      <nav className="flex px-1 sm:px-2" aria-label="Feed filters">
        {FEED_TABS.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <Link
              key={tab.id}
              href={tab.id === "for-you" ? "/" : `/?tab=${tab.id}`}
              aria-current={active ? "page" : undefined}
              title={tab.blurb}
              className={`relative flex flex-1 items-center justify-center rounded-t-xl py-2.5 text-[13px] font-semibold transition ${
                active ? "text-ink" : "text-muted hover:bg-card/70 hover:text-ink-soft"
              }`}
            >
              {tab.label}
              <span
                className={`absolute inset-x-0 bottom-0 mx-auto h-[2.5px] rounded-full bg-moss transition-all ${
                  active ? "w-10 opacity-100" : "w-0 opacity-0"
                }`}
              />
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
