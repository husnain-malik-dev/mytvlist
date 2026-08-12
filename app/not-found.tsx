import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-bold">Not found</h1>
      <p className="text-gray-400">The page or show you requested does not exist.</p>
      <Link href="/" className="font-semibold text-primary hover:text-primary/80">
        Return home
      </Link>
    </div>
  );
}
