import Link from "next/link";
import { FeatherMark } from "@/components/icons";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-6 py-16">
      <div className="w-full max-w-[440px] rounded-[28px] border border-line bg-card p-8 text-center shadow-[var(--shadow-lift)]">
        <FeatherMark size={40} className="mx-auto text-moss" />
        <p className="mt-5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-clay">
          404 · lost in the murmur
        </p>
        <h1 className="mt-2 font-display text-[30px] leading-tight tracking-[-0.03em] text-ink">
          This page went quiet.
        </h1>
        <p className="mx-auto mt-2 max-w-[320px] text-[13px] leading-relaxed text-muted">
          The person, post, or place you were looking for isn&apos;t here. The feed is still
          warm though.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-10 items-center rounded-full bg-ink px-5 text-[13px] font-semibold text-shell transition hover:bg-moss"
        >
          Back to the feed
        </Link>
      </div>
    </main>
  );
}
