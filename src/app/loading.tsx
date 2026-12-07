import { FeatherMark } from "@/components/icons";

function PostSkeleton() {
  return (
    <div className="border-b border-line/70 px-4 py-4 sm:px-5">
      <div className="flex gap-3">
        <div className="skeleton h-[42px] w-[42px] shrink-0 rounded-full" />
        <div className="min-w-0 flex-1 space-y-2 pt-1">
          <div className="skeleton h-2.5 w-32 rounded-full" />
          <div className="skeleton h-2.5 w-full rounded-full" />
          <div className="skeleton h-2.5 w-4/5 rounded-full" />
          <div className="skeleton h-2.5 w-1/3 rounded-full" />
          <div className="flex gap-6 pt-2">
            <div className="skeleton h-2.5 w-10 rounded-full" />
            <div className="skeleton h-2.5 w-10 rounded-full" />
            <div className="skeleton h-2.5 w-10 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Loading() {
  return (
    <div className="mx-auto flex w-full max-w-[1260px] items-start">
      <aside className="sticky top-0 hidden h-screen w-[252px] shrink-0 flex-col px-3 py-6 lg:flex">
        <div className="flex items-center gap-2.5 px-2">
          <FeatherMark size={30} className="text-moss/70" />
          <span className="font-display text-[26px] leading-none text-ink/70">murmur.</span>
        </div>
        <div className="mt-8 space-y-2">
          {[0, 1, 2, 3, 4].map((row) => (
            <div key={row} className="skeleton h-9 w-full rounded-2xl" />
          ))}
        </div>
        <div className="mt-6 skeleton h-11 w-full rounded-full" />
      </aside>

      <main className="min-h-screen w-full min-w-0 border-line/80 bg-shell/65 lg:max-w-[664px] lg:border-x">
        <div className="border-b border-line/80 px-4 pb-3 pt-4 sm:px-5">
          <div className="skeleton h-6 w-24 rounded-full" />
          <div className="mt-3 flex gap-4">
            {[0, 1, 2].map((tab) => (
              <div key={tab} className="skeleton h-3 w-20 rounded-full" />
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3 border-b border-line/80 px-4 py-4 sm:px-5">
          <div className="skeleton h-[42px] w-[42px] rounded-full" />
          <div className="skeleton h-3 w-1/2 rounded-full" />
        </div>
        {[0, 1, 2, 3].map((row) => (
          <PostSkeleton key={row} />
        ))}
      </main>

      <aside className="sticky top-0 hidden h-screen w-[344px] shrink-0 space-y-4 px-5 py-6 xl:block">
        <div className="skeleton h-11 w-full rounded-full" />
        <div className="skeleton h-48 w-full rounded-3xl" />
        <div className="skeleton h-56 w-full rounded-3xl" />
      </aside>
    </div>
  );
}
