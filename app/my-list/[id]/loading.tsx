export default function MyListLoading() {
  return (
    <main aria-busy="true" aria-label="Loading list" className="min-h-screen bg-background pb-24 pt-16">
      <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4 pb-10 pt-14 sm:pt-20">
          <div className="skeleton h-14 w-14 rounded-full" />
          <div>
            <div className="skeleton h-9 w-48" />
            <div className="skeleton mt-2 h-3 w-24 rounded-full" />
          </div>
        </div>
        <div className="skeleton h-[86px] rounded-2xl" />
        <div className="mt-10 flex gap-2 border-b border-border pb-4">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="skeleton h-7 w-20 rounded-full" />
          ))}
        </div>
        <div className="mt-6 grid gap-3 lg:grid-cols-2">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="flex gap-4 rounded-2xl border border-border/70 p-4">
              <div className="skeleton aspect-[2/3] w-20 rounded-lg" />
              <div className="flex-1 py-1">
                <div className="skeleton h-4 w-2/3 rounded-full" />
                <div className="skeleton mt-2 h-3 w-1/4 rounded-full" />
                <div className="skeleton mt-4 h-3 w-1/2 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
