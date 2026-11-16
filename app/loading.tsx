export default function Loading() {
  return (
    <main aria-busy="true" aria-label="Loading" className="min-h-screen bg-background pb-24 pt-16">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <div className="pb-10 pt-14 sm:pt-20">
          <div className="skeleton h-3.5 w-24 rounded-full" />
          <div className="skeleton mt-4 h-10 w-full max-w-md" />
          <div className="skeleton mt-4 h-3.5 w-40 rounded-full" />
        </div>
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 7 }, (_, index) => (
            <div key={index} className="w-[40%] shrink-0 sm:w-[24%] md:w-[19%] lg:w-[15.5%] xl:w-[13.6%]">
              <div className="skeleton aspect-[2/3]" />
              <div className="skeleton mt-3 h-3 w-3/4 rounded-full" />
              <div className="skeleton mt-2 h-2.5 w-1/3 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
