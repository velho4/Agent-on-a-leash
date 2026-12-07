"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RightRail } from "@/components/right-rail";
import { SideNav } from "@/components/side-nav";
import { UserSwitcher } from "@/components/user-switcher";
import {
  BookmarkIcon,
  FeatherMark,
  HomeIcon,
  PenIcon,
  SearchIcon,
  UserIcon,
} from "@/components/icons";
import type { Suggestion } from "@/lib/queries";
import type { FeedScope, PublicUser, Trend } from "@/lib/types";

type AppShellProps = {
  viewer: PublicUser;
  people: PublicUser[];
  trends: Trend[];
  suggestions: Suggestion[];
  activeTab?: FeedScope;
  children: ReactNode;
  showRail?: boolean;
};

export function AppShell({
  viewer,
  people,
  trends,
  suggestions,
  activeTab = "for-you",
  children,
  showRail = true,
}: AppShellProps) {
  const pathname = usePathname();

  const mobileLinks = [
    {
      href: "/?tab=for-you",
      label: "Home",
      icon: <HomeIcon size={21} />,
      active: pathname === "/" && activeTab === "for-you",
    },
    {
      href: "/search",
      label: "Explore",
      icon: <SearchIcon size={21} />,
      active: pathname.startsWith("/search"),
    },
    {
      href: "/?tab=bookmarks",
      label: "Saved",
      icon: <BookmarkIcon size={21} />,
      active: pathname === "/" && activeTab === "bookmarks",
    },
    {
      href: `/u/${viewer.handle}`,
      label: "You",
      icon: <UserIcon size={21} />,
      active: pathname.startsWith("/u/"),
    },
  ];

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line/80 bg-shell/90 px-4 backdrop-blur-md lg:hidden">
        <Link href="/" className="flex items-center gap-2">
          <FeatherMark size={24} className="text-moss" />
          <span className="font-display text-[21px] leading-none tracking-[-0.02em]">
            murmur<span className="text-clay">.</span>
          </span>
        </Link>
        <div className="flex items-center gap-1.5">
          <Link
            href="/search"
            aria-label="Search"
            className="grid h-9 w-9 place-items-center rounded-full text-ink-soft transition hover:bg-card hover:text-ink"
          >
            <SearchIcon size={19} />
          </Link>
          <UserSwitcher viewer={viewer} people={people} compact direction="down" />
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1260px] items-start">
        <aside className="thin-scroll sticky top-0 hidden h-screen w-[252px] shrink-0 flex-col overflow-y-auto px-3 py-6 lg:flex">
          <SideNav viewer={viewer} people={people} activeTab={activeTab} />
        </aside>

        <main className="min-h-screen w-full min-w-0 border-line/80 bg-shell/65 pb-20 lg:max-w-[664px] lg:border-x lg:pb-0">
          <div className="sticky top-14 z-30 flex items-center justify-between border-b border-line/80 bg-shell/95 px-4 py-2 backdrop-blur-md lg:top-0">
            <span className="text-xs font-semibold tracking-wide text-muted">WORKSPACE</span>
            <div className="flex rounded-full border border-line bg-paper p-1 text-xs font-semibold">
              <Link href="/" aria-current={pathname !== "/chat" ? "page" : undefined} className={`rounded-full px-4 py-2 transition ${pathname !== "/chat" ? "bg-moss text-white" : "text-muted hover:text-ink"}`}>Social</Link>
              <Link href="/chat" aria-current={pathname === "/chat" ? "page" : undefined} className={`rounded-full px-4 py-2 transition ${pathname === "/chat" ? "bg-moss text-white" : "text-muted hover:text-ink"}`}>Agent Chat</Link>
            </div>
          </div>
          {children}
        </main>

        {showRail && (
          <aside className="thin-scroll sticky top-0 hidden h-screen w-[344px] shrink-0 overflow-y-auto px-5 py-6 xl:block">
            <RightRail trends={trends} suggestions={suggestions} />
          </aside>
        )}
      </div>

      <Link
        href="/?tab=for-you#compose"
        aria-label="Write a post"
        className="fixed bottom-[76px] right-4 z-40 grid h-12 w-12 place-items-center rounded-full bg-clay text-shell shadow-[var(--shadow-lift)] transition active:scale-95 lg:hidden"
      >
        <PenIcon size={20} />
      </Link>

      <nav
        aria-label="Mobile primary"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-line/80 bg-shell/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <div className="flex items-stretch justify-around">
          {mobileLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              aria-current={link.active ? "page" : undefined}
              className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-semibold tracking-wide transition ${
                link.active ? "text-moss" : "text-muted hover:text-ink"
              }`}
            >
              <span
                className={`grid h-8 w-12 place-items-center rounded-full transition ${
                  link.active ? "bg-moss-soft" : ""
                }`}
              >
                {link.icon}
              </span>
              {link.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
