import { AppShell } from "@/components/app-shell";
import { FeedHeader } from "@/components/feed-header";
import { FeedSurface } from "@/components/feed-surface";
import { ensureSeed } from "@/db/seed";
import { getShellData } from "@/lib/page-data";
import { feedVersion, getFeed } from "@/lib/queries";
import type { FeedScope } from "@/lib/types";

export const dynamic = "force-dynamic";

const SCOPES: FeedScope[] = ["for-you", "following", "bookmarks"];

type HomePageProps = {
  searchParams: Promise<{ tab?: string; topic?: string }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  await ensureSeed();
  const params = await searchParams;
  const scope = SCOPES.includes(params.tab as FeedScope)
    ? (params.tab as FeedScope)
    : "for-you";
  const topic = params.topic?.trim().toLowerCase() || undefined;

  const shell = await getShellData();
  const feed = await getFeed({
    viewerId: shell.viewer.id,
    scope,
    topic,
    limit: 10,
  });

  const emptyState =
    scope === "bookmarks"
      ? {
          title: "Nothing saved yet.",
          copy: "Tap the bookmark on any post and it will wait for you right here.",
          cta: { href: "/", label: "Browse the feed" },
        }
      : scope === "following"
        ? {
            title: "Your following feed is quiet.",
            copy: "Follow a few people from the suggestions and their posts will start landing here.",
            cta: { href: "/search", label: "Find people to follow" },
          }
        : topic
          ? {
              title: `No posts under #${topic} yet.`,
              copy: "Try another topic, or write the first post with that tag.",
              cta: { href: "/", label: "Clear the filter" },
            }
          : {
              title: "The feed is empty.",
              copy: "Be the first to say something — the composer is right at the top.",
            };

  return (
    <AppShell {...shell} activeTab={scope}>
      <FeedHeader activeTab={scope} topic={topic} />
      <FeedSurface
        key={`${scope}-${topic ?? "all"}-${feedVersion(feed.items)}`}
        viewer={shell.viewer}
        initialPosts={feed.items}
        initialCursor={feed.nextCursor}
        scope={scope}
        topic={topic}
        showComposer={scope !== "bookmarks"}
        emptyState={emptyState}
      />
    </AppShell>
  );
}
