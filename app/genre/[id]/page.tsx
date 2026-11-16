import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageNavigation, { parsePageParam } from "@/components/PageNavigation";
import { TitleSearchResults } from "@/components/TitleSearchResults";
import { getDiscoverMovies, getMovieGenres, TMDB_MAX_PAGE } from "@/lib/getMovies";

type Props = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ page?: string | string[] }>;
};

/**
 * Genre names come from TMDB, never from the URL, so the heading can't be spoofed.
 * Returns null for an unknown genre and undefined when TMDB is unreachable (so
 * an outage does not turn every genre page into a 404).
 */
async function getGenreName(id: string): Promise<string | null | undefined> {
  try {
    const genres = await getMovieGenres();
    return genres.find((genre) => String(genre.id) === id)?.name ?? null;
  } catch {
    return undefined;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const name = await getGenreName(id);
  // Resolved before streaming for crawlers, so unknown genres get a real 404.
  if (name === null) notFound();
  if (name === undefined) return { title: "Movies by genre" };
  return {
    title: `${name} movies`,
    description: `Browse popular ${name.toLowerCase()} movies and add them to your list on MY TV LIST.`,
    alternates: { canonical: `/genre/${id}` },
  };
}

async function GenrePage({ params, searchParams }: Props) {
  const [{ id }, resolvedSearchParams] = await Promise.all([params, searchParams]);
  if (!/^\d+$/.test(id)) notFound();

  const name = await getGenreName(id);
  if (name === null) notFound();
  const genreName = name ?? "Genre";

  const page = parsePageParam(resolvedSearchParams?.page, TMDB_MAX_PAGE);
  const data = await getDiscoverMovies(id, page);
  const basePath = `/genre/${id}`;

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
                {genreName} <span className="text-primary">movies</span>
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Popular movies in the {genreName.toLowerCase()} genre.
              </p>
            </div>
            <span className="w-fit rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold text-muted-foreground">
              {data.total_results.toLocaleString()} {data.total_results === 1 ? "movie" : "movies"}
            </span>
          </div>
        </header>

        <TitleSearchResults movies={data.results.map((movie) => ({ ...movie, media_type: "movie" as const }))} />

        <PageNavigation
          page={page}
          totalPages={data.total_pages}
          hrefForPage={(target) => (target === 1 ? basePath : `${basePath}?page=${target}`)}
        />
      </div>
    </main>
  );
}

export default GenrePage;
