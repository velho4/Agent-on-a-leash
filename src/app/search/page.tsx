import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { Avatar } from "@/components/avatar";
import { FeedSurface } from "@/components/feed-surface";
import { FollowButton } from "@/components/follow-button";
import { ArrowLeftIcon, SearchIcon, SparkIcon } from "@/components/icons";
import { ensureSeed } from "@/db/seed";
import { getShellData } from "@/lib/page-data";
import { feedVersion, getDiscoverPeople, getFeed, getSuggestions } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Explore · Murmur",
};

type SearchPageProps = {
  searchParams: Promise<{ q?: string }>;
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
  await ensureSeed();
  const params = await searchParams;
  const q = params.q?.trim() ?? "";

  const shell = await getShellData();
  const viewerId = shell.viewer.id;

  const [people, posts] = await Promise.all([
    q ? getSuggestions(viewerId, 8, q) : getDiscoverPeople(viewerId, 6),
    q
      ? getFeed({ viewerId, query: q, limit: 10 })
      : Promise.resolve({ items: [], nextCursor: null }),
  ]);

  return (
    <AppShell {...shell} activeTab="for-you">
      <div className="sticky top-14 z-30 border-b border-line/80 bg-shell/90 px-3 py-3 backdrop-blur-md sm:px-4 lg:top-0">
        <div className="flex items-center gap-2">
          <Link
            href="/"
            aria-label="Back to feed"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-soft transition hover:bg-card hover:text-ink"
          >
            <ArrowLeftIcon size={18} />
          </Link>
          <form action="/search" className="relative flex-1">
            <SearchIcon
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              name="q"
              defaultValue={q}
              autoFocus
              placeholder="Search people, posts, ideas"
              aria-label="Search"
              className="h-10 w-full rounded-full border border-line bg-card pl-10 pr-20 text-[13.5px] text-ink placeholder:text-muted focus:border-moss/40 focus:outline-none focus:ring-2 focus:ring-moss/15"
            />
            <button
              type="submit"
              className="absolute right-1 top-1/2 h-8 -translate-y-1/2 rounded-full bg-ink px-3.5 text-[12px] font-semibold text-shell transition hover:bg-moss"
            >
              Search
            </button>
          </form>
        </div>
      </div>

      <div className="px-4 pb-3 pt-4 sm:px-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-clay">
          {q ? "Search" : "Explore"}
        </p>
        <h1 className="mt-1 font-display text-[24px] leading-tight tracking-[-0.025em] text-ink">
          {q ? <>Results for “{q}”</> : "Find your people"}
        </h1>
        <p className="mt-1 text-[12px] text-muted">
          {q
            ? `${people.length} ${people.length === 1 ? "person" : "people"} · ${
                posts.items.length
              }${posts.nextCursor ? "+" : ""} ${posts.items.length === 1 ? "post" : "posts"}`
            : "Eight fictional people, one shared database. Search by name, handle, or a phrase from a post."}
        </p>
      </div>

      <section className="border-t border-line/80 px-4 py-4 sm:px-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[17px] tracking-[-0.01em]">
            {q ? "People" : "Worth a follow"}
          </h2>
          <span className="text-[11px] text-muted">
            {q ? `${people.length} found` : "suggested for you"}
          </span>
        </div>

        <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {people.map((person) => (
            <li
              key={person.id}
              className="flex items-start gap-3 rounded-2xl border border-line bg-card p-3 transition hover:border-line-strong hover:shadow-[var(--shadow-soft)]"
            >
              <Link href={`/u/${person.handle}`} className="shrink-0">
                <Avatar user={person} size={40} />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={`/u/${person.handle}`} className="block min-w-0">
                  <span className="block truncate text-[13.5px] font-semibold leading-tight text-ink hover:text-moss">
                    {person.name}
                  </span>
                  <span className="block truncate text-[11.5px] text-muted">
                    @{person.handle} · {person.followerCount} followers
                  </span>
                </Link>
                <p className="mt-1 line-clamp-2 text-[11.5px] leading-snug text-ink-soft">
                  {person.bio}
                </p>
              </div>
              <FollowButton handle={person.handle} initialFollowing={person.isFollowing} />
            </li>
          ))}
          {people.length === 0 && (
            <li className="rounded-2xl border border-dashed border-line-strong px-4 py-6 text-[12.5px] text-muted">
              No people match “{q}”. Try a handle like <span className="font-medium">june</span>.
            </li>
          )}
        </ul>
      </section>

      {q ? (
        <section className="border-t border-line/80">
          <div className="flex items-center justify-between px-4 pb-1 pt-4 sm:px-5">
            <h2 className="font-display text-[17px] tracking-[-0.01em]">Posts</h2>
            <span className="text-[11px] text-muted">matching your words</span>
          </div>
          <FeedSurface
            key={`${q}-${feedVersion(posts.items)}`}
            viewer={shell.viewer}
            initialPosts={posts.items}
            initialCursor={posts.nextCursor}
            query={q}
            showComposer={false}
            emptyState={{
              title: "No posts match that phrase.",
              copy: "Try something broader — “clay”, “soup”, or “city” usually turn something up.",
              cta: { href: "/search", label: "Clear search" },
            }}
          />
        </section>
      ) : (
        <section className="border-t border-line/80 px-4 py-4 sm:px-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[17px] tracking-[-0.01em]">Browse by topic</h2>
            <SparkIcon size={14} className="text-clay" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {shell.trends.map((trend) => (
              <Link
                key={trend.topic}
                href={`/?topic=${encodeURIComponent(trend.topic)}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-[12px] font-medium text-ink-soft transition hover:border-moss/30 hover:bg-moss-soft hover:text-moss"
              >
                #{trend.topic}
                <span className="text-[10.5px] text-muted">{trend.count}</span>
              </Link>
            ))}
          </div>
          <p className="mt-4 text-[11.5px] leading-relaxed text-muted">
            Search is a simple case-insensitive match on post bodies and profile fields —
            swap in Postgres full-text search when you outgrow it.
          </p>
        </section>
      )}
    </AppShell>
  );
}
