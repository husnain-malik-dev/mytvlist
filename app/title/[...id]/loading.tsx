export default function TitleLoading() {
  return (
    <main aria-busy="true" aria-label="Loading title" className="min-h-screen bg-background pb-24">
      <div className="mx-auto max-w-[1320px] px-4 pt-24 sm:px-6 lg:px-8">
        <div className="skeleton h-4 w-20 rounded-full" />
        <div className="mt-8 grid gap-8 md:grid-cols-[220px_minmax(0,1fr)] md:gap-12 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-16">
          <div className="skeleton aspect-[2/3] w-36 rounded-2xl sm:w-44 md:w-full" />
          <div className="md:pt-6">
            <div className="skeleton h-3.5 w-16 rounded-full" />
            <div className="skeleton mt-3 h-12 w-full max-w-lg" />
            <div className="skeleton mt-5 h-3.5 w-48 rounded-full" />
            <div className="mt-5 flex gap-1.5">
              <div className="skeleton h-6 w-16 rounded-full" />
              <div className="skeleton h-6 w-20 rounded-full" />
            </div>
            <div className="mt-6 max-w-2xl space-y-2.5">
              <div className="skeleton h-3.5 w-full rounded-full" />
              <div className="skeleton h-3.5 w-full rounded-full" />
              <div className="skeleton h-3.5 w-2/3 rounded-full" />
            </div>
            <div className="mt-8 flex gap-2">
              <div className="skeleton h-10 w-32 rounded-full" />
              <div className="skeleton h-10 w-36 rounded-full" />
              <div className="skeleton h-10 w-36 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
