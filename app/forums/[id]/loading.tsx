export default function ForumThreadLoading() {
  return (
    <main aria-busy="true" aria-label="Loading discussion" className="mx-auto mb-32 mt-24 max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="skeleton h-4 w-36 rounded-full" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          <div className="skeleton h-72 rounded-2xl" />
          <div className="skeleton h-28 rounded-2xl" />
        </div>
        <div className="skeleton hidden h-56 rounded-2xl lg:block" />
      </div>
    </main>
  );
}
