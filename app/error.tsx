"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-bold">Something went wrong</h1>
      <p className="text-gray-400">Please try again. If the problem continues, check the service configuration.</p>
      <button type="button" onClick={() => reset()} className="rounded-full bg-primary px-5 py-2 font-semibold text-primary-foreground hover:bg-primary/90">
        Try again
      </button>
    </div>
  );
}
