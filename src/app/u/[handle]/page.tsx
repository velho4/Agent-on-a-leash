import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { FeedSurface } from "@/components/feed-surface";
import { ProfileHeader } from "@/components/profile-header";
import { ensureSeed } from "@/db/seed";
import { getShellData } from "@/lib/page-data";
import { feedVersion, getFeed, getProfile } from "@/lib/queries";

export const dynamic = "force-dynamic";

type ProfilePageProps = {
  params: Promise<{ handle: string }>;
};

export async function generateMetadata({ params }: ProfilePageProps): Promise<Metadata> {
  const { handle } = await params;
  const clean = decodeURIComponent(handle).replace(/^@/, "");
  return { title: `@${clean} on Murmur` };
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  await ensureSeed();
  const { handle } = await params;
  const cleanHandle = decodeURIComponent(handle).replace(/^@/, "").toLowerCase();

  const shell = await getShellData();
  const profile = await getProfile(cleanHandle, shell.viewer.id);
  if (!profile) notFound();

  const feed = await getFeed({
    viewerId: shell.viewer.id,
    authorHandle: profile.handle,
    limit: 10,
  });

  return (
    <AppShell {...shell} activeTab="for-you">
      <ProfileHeader profile={profile} />
      <FeedSurface
        key={`${profile.handle}-${feedVersion(feed.items)}`}
        viewer={shell.viewer}
        initialPosts={feed.items}
        initialCursor={feed.nextCursor}
        authorHandle={profile.handle}
        showComposer={profile.isViewer}
        emptyState={{
          title: profile.isViewer ? "You haven't posted yet." : `${profile.name} hasn't posted yet.`,
          copy: profile.isViewer
            ? "Write the first one — it will show up here and in the home feed."
            : "Check back soon. In the meantime, the home feed has plenty going on.",
          cta: profile.isViewer ? undefined : { href: "/", label: "Back to the feed" },
        }}
      />
    </AppShell>
  );
}
