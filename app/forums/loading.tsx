export default function ForumsLoading() {
  return (
    <main aria-busy="true" aria-label="Loading discussions" className="mx-auto mb-32 mt-24 max-w-4xl px-4 sm:px-6">
      <div className="pt-6 sm:pt-10">
        <div className="skeleton h-3.5 w-20 rounded-full" />
        <div className="skeleton mt-3 h-9 w-56" />
      </div>
      <div className="skeleton mt-8 h-40 rounded-2xl" />
      <div className="mt-8 space-y-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="skeleton h-40 rounded-2xl" />
        ))}
      </div>
    </main>
  );
}
