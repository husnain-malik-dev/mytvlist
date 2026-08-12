export default function TitleLoading() {
  return (
    <main className="min-h-screen bg-background pb-20 pt-[72px]">
      <div className="mx-auto max-w-[1440px] animate-pulse px-4 pt-8 sm:px-6 lg:px-10">
        <div className="h-4 w-32 rounded-full bg-secondary" />
        <div className="mt-12 grid gap-8 md:grid-cols-[220px_minmax(0,1fr)] lg:grid-cols-[260px_minmax(0,1fr)]">
          <div className="aspect-[2/3] rounded-2xl bg-secondary" />
          <div className="self-end">
            <div className="h-4 w-28 rounded-full bg-secondary" />
            <div className="mt-5 h-20 max-w-2xl rounded-xl bg-secondary" />
            <div className="mt-6 h-5 max-w-md rounded-full bg-secondary" />
            <div className="mt-6 h-24 max-w-2xl rounded-xl bg-secondary" />
          </div>
        </div>
        <div className="mt-16 h-32 rounded-2xl bg-secondary" />
      </div>
    </main>
  );
}
