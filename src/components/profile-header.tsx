import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { FollowButton } from "@/components/follow-button";
import { FeatherMark, LinkIcon, MapPinIcon } from "@/components/icons";
import { accentRamp, compactNumber } from "@/lib/format";
import type { UserProfile } from "@/lib/queries";

export function ProfileHeader({ profile }: { profile: UserProfile }) {
  const ramp = accentRamp(profile.accent);

  return (
    <section aria-label={`${profile.name} profile`}>
      <div
        className="relative h-32 overflow-hidden sm:h-40"
        style={{
          backgroundImage: `linear-gradient(135deg, ${ramp.from}, ${ramp.to})`,
        }}
      >
        <div className="cover-weave absolute inset-0 opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-shell/40 to-transparent" />
        <FeatherMark
          size={140}
          className="absolute -right-4 -top-6 rotate-12 text-white/25"
        />
      </div>

      <div className="px-4 pb-4 sm:px-5">
        <div className="-mt-9 flex items-end justify-between gap-3">
          <Avatar user={profile} size={76} ring className="shadow-[var(--shadow-lift)]" />
          <div className="pb-1">
            {profile.isViewer ? (
              <span className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-card px-3.5 text-[12px] font-semibold text-ink-soft">
                <span className="h-1.5 w-1.5 rounded-full bg-moss" />
                This is you
              </span>
            ) : (
              <FollowButton
                handle={profile.handle}
                initialFollowing={profile.isFollowing}
                size="md"
              />
            )}
          </div>
        </div>

        <h1 className="mt-3 font-display text-[27px] leading-tight tracking-[-0.025em] text-ink">
          {profile.name}
        </h1>
        <p className="text-[13px] text-muted">@{profile.handle}</p>

        {profile.bio && (
          <p className="mt-2.5 max-w-[520px] text-[14px] leading-relaxed text-ink-soft">
            {profile.bio}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-muted">
          {profile.location && (
            <span className="inline-flex items-center gap-1">
              <MapPinIcon size={13} />
              {profile.location}
            </span>
          )}
          {profile.website && (
            <a
              href={`https://${profile.website.replace(/^https?:\/\//, "")}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-moss transition hover:underline"
            >
              <LinkIcon size={13} />
              {profile.website}
            </a>
          )}
          <span className="inline-flex items-center gap-1">
            <span className="h-1 w-1 rounded-full bg-line-strong" />
            {profile.isViewer ? "You are here" : profile.isFollowing ? "You follow them" : "Not following yet"}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-5 border-t border-line/80 pt-3.5">
          <Stat label="posts" value={profile.postCount} />
          <Stat label="following" value={profile.followingCount} />
          <Stat label="followers" value={profile.followerCount} />
        </div>
      </div>

      <div className="sticky top-14 z-30 flex items-center justify-between border-b border-line/80 bg-shell/90 px-4 py-3 backdrop-blur-md sm:px-5 lg:top-0">
        <h2 className="text-[13px] font-semibold text-ink">
          Posts
          <span className="ml-2 rounded-full bg-card px-2 py-0.5 text-[11px] font-medium text-muted">
            {compactNumber(profile.postCount)}
          </span>
        </h2>
        <Link href="/" className="text-[11.5px] font-medium text-muted transition hover:text-moss">
          Back to feed
        </Link>
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="text-[15px] font-semibold tabular-nums text-ink">
        {compactNumber(value)}
      </span>
      <span className="text-[11.5px] text-muted">{label}</span>
    </div>
  );
}
