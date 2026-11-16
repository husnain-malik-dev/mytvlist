import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageNavigation, { parsePageParam } from "@/components/PageNavigation";
import { TitleSearchResults } from "@/components/TitleSearchResults";
import { getSearchedMulti, TMDB_MAX_PAGE } from "@/lib/getMovies";

type Props = {
  params: Promise<{ term: string }>;
  searchParams?: Promise<{ page?: string | string[] }>;
};

function decodeTerm(term: string) {
  try {
    const decoded = decodeURIComponent(term).trim();
    return decoded.length >= 2 && decoded.length <= 50 ? decoded : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const term = decodeTerm((await params).term);
  return {
    title: term ? `Search: ${term}` : "Search",
    // Search result pages are thin, ever-changing content; keep them out of the index.
    robots: { index: false, follow: true },
  };
}

async function SearchPage({ params, searchParams }: Props) {
  const [{ term }, resolvedSearchParams] = await Promise.all([params, searchParams]);
  const termToUse = decodeTerm(term);
  if (!termToUse) notFound();

  const page = parsePageParam(resolvedSearchParams?.page, TMDB_MAX_PAGE);
  const data = await getSearchedMulti(termToUse, page);
  // TMDB's multi search also returns people; this page only lists titles.
  const movies = data.results.filter((movie) => movie.media_type !== "person");
  const basePath = `/search/${encodeURIComponent(termToUse)}`;

  return (
    <main className="min-h-screen bg-background pb-20 pt-[72px]">
      <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
        <header className="border-b border-border/70 py-10 sm:py-14">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.3em] text-primary">
            Search library
          </p>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-4xl">
                Results for <span className="text-primary">“{termToUse}”</span>
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Browse movies and TV shows matching your search.
              </p>
            </div>
            <span className="w-fit rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold text-muted-foreground">
              {data.total_results.toLocaleString()} {data.total_results === 1 ? "match" : "matches"}
            </span>
          </div>
        </header>

        <TitleSearchResults movies={movies} />

        <PageNavigation
          page={page}
          totalPages={data.total_pages}
          hrefForPage={(target) => (target === 1 ? basePath : `${basePath}?page=${target}`)}
        />
      </div>
    </main>
  );
}

export default SearchPage;
