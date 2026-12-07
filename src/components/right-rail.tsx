"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { FollowButton } from "@/components/follow-button";
import { SearchIcon, SparkIcon, UsersIcon } from "@/components/icons";
import type { Suggestion } from "@/lib/queries";
import type { Trend } from "@/lib/types";

type RightRailProps = {
  trends: Trend[];
  suggestions: Suggestion[];
};

export function RightRail({ trends, suggestions }: RightRailProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={onSubmit} className="relative">
        <SearchIcon
          size={17}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search people & posts"
          aria-label="Search people and posts"
          className="h-11 w-full rounded-full border border-line bg-card pl-10 pr-4 text-[13.5px] text-ink placeholder:text-muted focus:border-moss/40 focus:outline-none focus:ring-2 focus:ring-moss/15"
        />
      </form>

      <section className="overflow-hidden rounded-3xl border border-line bg-card">
        <div className="flex items-center justify-between border-b border-line/80 px-4 py-3">
          <h2 className="font-display text-[16px] tracking-[-0.01em]">Lately in the feed</h2>
          <SparkIcon size={15} className="text-clay" />
        </div>
        <ul className="py-1">
          {trends.map((trend, index) => (
            <li key={trend.topic}>
              <Link
                href={`/?topic=${encodeURIComponent(trend.topic)}`}
                className="group flex items-start gap-3 px-4 py-2 transition hover:bg-paper/70"
              >
                <span className="w-3 pt-0.5 font-display text-[12px] text-muted">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-semibold text-ink group-hover:text-moss">
                    #{trend.topic}
                  </span>
                  <span className="block text-[11.5px] text-muted">
                    {trend.count} {trend.count === 1 ? "post" : "posts"}
                  </span>
                </span>
              </Link>
            </li>
          ))}
          {trends.length === 0 && (
            <li className="px-4 py-3 text-[12.5px] text-muted">No topics yet.</li>
          )}
        </ul>
      </section>

      <section className="overflow-hidden rounded-3xl border border-line bg-card">
        <div className="flex items-center justify-between border-b border-line/80 px-4 py-3">
          <h2 className="font-display text-[16px] tracking-[-0.01em]">Worth a follow</h2>
          <UsersIcon size={16} className="text-moss" />
        </div>
        <ul>
          {suggestions.map((person) => (
            <li
              key={person.id}
              className="flex items-start gap-3 border-b border-line/60 px-4 py-3 last:border-b-0"
            >
              <Link href={`/u/${person.handle}`} className="shrink-0">
                <Avatar user={person} size={38} />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={`/u/${person.handle}`} className="block">
                  <span className="block truncate text-[13.5px] font-semibold leading-tight hover:text-moss">
                    {person.name}
                  </span>
                  <span className="block truncate text-[11.5px] text-muted">
                    @{person.handle}
                  </span>
                </Link>
                <p className="mt-1 line-clamp-2 text-[11.5px] leading-snug text-ink-soft">
                  {person.bio}
                </p>
              </div>
              <FollowButton handle={person.handle} initialFollowing={person.isFollowing} />
            </li>
          ))}
          {suggestions.length === 0 && (
            <li className="px-4 py-4 text-[12.5px] text-muted">
              You already follow everyone in this demo. Add more people in
              <code className="mx-1 rounded bg-paper px-1 py-0.5 text-[11px]">src/db/seed.ts</code>
              .
            </li>
          )}
        </ul>
      </section>

      <section className="rounded-3xl border border-line/80 bg-paper/60 p-4">
        <h2 className="font-display text-[15px]">Built to be extended</h2>
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
          The feed is server-rendered from Postgres and every action is a small API route.
          Natural next steps: threads, notifications, image uploads, real auth.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {["threads", "notifications", "auth", "uploads"].map((item) => (
            <span
              key={item}
              className="rounded-full border border-line bg-card px-2 py-0.5 text-[10.5px] font-medium text-ink-soft"
            >
              {item}
            </span>
          ))}
        </div>
      </section>

      <footer className="px-1 pb-4 text-[10.5px] leading-relaxed text-muted">
        <p>Murmur · a mock social feed</p>
        <p className="mt-1">Next.js App Router · Drizzle ORM · PostgreSQL</p>
      </footer>
    </div>
  );
}
