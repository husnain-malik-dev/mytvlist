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
    <main className="min-h-screen bg-background pb-24 pt-16">
      <div className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-8">
        <header className="pb-6 pt-14 sm:pt-20">
          <p className="text-[13px] text-muted-foreground">Search</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-foreground sm:text-4xl">
            {termToUse}
          </h1>
          <p className="mt-3 font-mono text-xs text-muted-foreground">
            {data.total_results.toLocaleString()} {data.total_results === 1 ? "result" : "results"}
          </p>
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
