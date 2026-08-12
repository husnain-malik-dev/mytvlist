export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading page"
      className="min-h-screen bg-background pb-20 pt-[72px]"
    >
      <div className="mx-auto max-w-[1440px] animate-pulse px-4 sm:px-6 lg:px-10">
        <div className="border-b border-border/70 py-10 sm:py-14">
          <div className="h-3 w-36 rounded-full bg-secondary/75" />
          <div className="mt-8 h-3 w-28 rounded-full bg-secondary/75" />
          <div className="mt-4 h-14 w-full max-w-2xl rounded-xl bg-secondary/75 sm:h-16" />
          <div className="mt-5 h-4 w-full max-w-3xl rounded-full bg-secondary/75" />
          <div className="mt-3 h-4 w-2/3 max-w-2xl rounded-full bg-secondary/75" />
        </div>

        <div className="space-y-10 py-10 sm:py-14">
          <div className="h-7 w-64 rounded-lg bg-secondary/75" />
          <div className="space-y-4">
            <div className="h-4 w-full rounded-full bg-secondary/75" />
            <div className="h-4 w-full rounded-full bg-secondary/75" />
            <div className="h-4 w-4/5 rounded-full bg-secondary/75" />
          </div>

          <div className="h-7 w-72 rounded-lg bg-secondary/75" />
          <div className="space-y-4">
            <div className="h-4 w-full rounded-full bg-secondary/75" />
            <div className="h-4 w-full rounded-full bg-secondary/75" />
            <div className="h-4 w-3/5 rounded-full bg-secondary/75" />
          </div>

          <div className="h-28 w-full rounded-2xl bg-secondary/75" />
        </div>
      </div>
    </main>
  );
}
