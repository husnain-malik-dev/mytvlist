import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-6 pt-16 text-center">
      <p className="font-mono text-xs text-muted-foreground">404</p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">This page isn’t showing</h1>
      <p className="mt-2 text-[15px] text-muted-foreground">The page or title you were looking for doesn’t exist.</p>
      <Link
        href="/"
        className="mt-7 inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85"
      >
        Back to discover
      </Link>
    </main>
  );
}
