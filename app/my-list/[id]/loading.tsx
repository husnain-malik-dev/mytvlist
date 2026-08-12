function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-xl bg-secondary/70 ${className}`} />;
}

function WatchlistSkeletonCard() {
  return (
    <div className="flex gap-3 rounded-2xl border border-border/70 bg-card/60 p-3 sm:gap-4 sm:p-4">
      <Skeleton className="h-28 w-20 shrink-0 sm:h-32 sm:w-[5.5rem]" />
      <div className="min-w-0 flex-1 space-y-3 py-1">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-2/3" />
        <Skeleton className="h-3 w-20" />
      </div>
    </div>
  );
}

export default function WatchlistLoading() {
  return (
    <main className="min-h-screen bg-background pb-20 pt-[72px]">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <header className="border-b border-border/70 py-8 sm:py-12">
          <Skeleton className="h-3 w-36" />
          <div className="mt-8 flex items-center gap-4">
            <Skeleton className="h-14 w-14 rounded-2xl sm:h-16 sm:w-16" />
            <div className="space-y-3">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-10 w-64 sm:w-96" />
              <Skeleton className="h-3 w-28" />
            </div>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="rounded-2xl border border-border/70 bg-card/45 p-4">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="mt-4 h-8 w-14" />
                <Skeleton className="mt-2 h-3 w-20" />
              </div>
            ))}
          </div>
        </header>

        <section className="pt-8">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="mt-2 h-8 w-40" />
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {Array.from({ length: 6 }, (_, index) => (
              <WatchlistSkeletonCard key={index} />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
