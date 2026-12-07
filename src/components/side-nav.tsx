"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookmarkIcon,
  FeatherMark,
  HomeIcon,
  PenIcon,
  SearchIcon,
  UserIcon,
  UsersIcon,
} from "@/components/icons";
import { UserSwitcher } from "@/components/user-switcher";
import type { FeedScope, PublicUser } from "@/lib/types";

type SideNavProps = {
  viewer: PublicUser;
  people: PublicUser[];
  activeTab: FeedScope;
};

export function SideNav({ viewer, people, activeTab }: SideNavProps) {
  const pathname = usePathname();
  const onHome = pathname === "/";
  const onSearch = pathname.startsWith("/search");
  const onProfile = pathname.startsWith("/u/");

  const links = [
    {
      href: "/?tab=for-you",
      label: "Home",
      icon: <HomeIcon size={19} />,
      active: onHome && activeTab === "for-you",
    },
    {
      href: "/?tab=following",
      label: "Following",
      icon: <UsersIcon size={19} />,
      active: onHome && activeTab === "following",
    },
    {
      href: "/?tab=bookmarks",
      label: "Saved",
      icon: <BookmarkIcon size={19} />,
      active: onHome && activeTab === "bookmarks",
    },
    {
      href: "/search",
      label: "Explore",
      icon: <SearchIcon size={19} />,
      active: onSearch,
    },
    {
      href: `/u/${viewer.handle}`,
      label: "Profile",
      icon: <UserIcon size={19} />,
      active: onProfile,
    },
  ];

  return (
    <div className="flex h-full flex-col">
      <Link href="/" className="group mb-7 flex items-center gap-2.5 px-2">
        <FeatherMark size={30} className="text-moss transition-transform group-hover:-rotate-6" />
        <span className="font-display text-[27px] leading-none tracking-[-0.02em] text-ink">
          murmur<span className="text-clay">.</span>
        </span>
      </Link>

      <nav aria-label="Primary" className="flex flex-col gap-1">
        {links.map((link) => (
          <Link
            key={link.label}
            href={link.href}
            aria-current={link.active ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[14.5px] transition-all ${
              link.active
                ? "bg-moss font-semibold text-shell shadow-[var(--shadow-soft)]"
                : "font-medium text-ink-soft hover:bg-card hover:text-ink"
            }`}
          >
            <span className={link.active ? "text-shell" : "text-ink-soft group-hover:text-moss"}>
              {link.icon}
            </span>
            {link.label}
          </Link>
        ))}
      </nav>

      <Link
        href="/?tab=for-you#compose"
        className="mt-6 flex h-11 items-center justify-center gap-2 rounded-full bg-clay text-[14px] font-semibold text-shell shadow-[var(--shadow-soft)] transition-all hover:bg-[#9d4827] active:scale-[0.98]"
      >
        <PenIcon size={17} />
        Write a post
      </Link>

      <div className="mt-8 rounded-2xl border border-line/80 bg-card/60 p-3.5">
        <p className="font-display text-[15px] leading-snug text-ink">A quieter feed.</p>
        <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
          No algorithms, no ads — just people you chose, and a few you might like.
        </p>
        <p className="mt-2.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-moss">
          demo build · v0.1
        </p>
      </div>

      <div className="mt-auto pt-6">
        <UserSwitcher viewer={viewer} people={people} />
        <p className="mt-2 px-2 text-[10.5px] leading-relaxed text-muted">
          Fictional people, real Postgres. Switch personas above to test the feed from a
          different seat.
        </p>
      </div>
    </div>
  );
}
