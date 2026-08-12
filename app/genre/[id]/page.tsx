import { notFound } from "next/navigation";
import { TitleSearchResults } from "@/components/TitleSearchResults";
import { getDiscoverMovies } from "@/lib/getMovies";

async function GenrePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{
    genre?: string;
  }>;
}) {
  const [resolvedParams, resolvedSearchParams] = await Promise.all([params, searchParams]);
  if (!/^\d+$/.test(resolvedParams.id)) notFound();

  const genre = resolvedSearchParams?.genre?.trim() || "Genre";
  const movies = await getDiscoverMovies(resolvedParams.id);

  return (
    <main className="min-h-screen bg-background pb-20 pt-[72px]">
      <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
        <header className="border-b border-border/70 py-10 sm:py-14">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.3em] text-primary">
            Genre library
          </p>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-4xl">
                {genre} <span className="text-primary">titles</span>
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Browse movies and TV shows in the {genre.toLowerCase()} genre.
              </p>
            </div>
            <span className="w-fit rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold text-muted-foreground">
              {movies.length} {movies.length === 1 ? "result" : "results"}
            </span>
          </div>
        </header>

        <TitleSearchResults movies={movies} />
      </div>
    </main>
  );
}

export default GenrePage;
