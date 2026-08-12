import { notFound } from "next/navigation";
import { TitleSearchResults } from "@/components/TitleSearchResults";
import { getSearchedMulti } from "@/lib/getMovies";

type Props = {
  params: Promise<{
    term: string;
  }>;
};

async function SearchPage({ params }: Props) {
  const { term } = await params;
  if (!term) notFound();

  let termToUse: string;
  try {
    termToUse = decodeURIComponent(term).trim();
  } catch {
    notFound();
  }

  if (termToUse.length < 2 || termToUse.length > 50) notFound();

  const movies = (await getSearchedMulti(termToUse)).filter(
    (movie) => movie.media_type !== "person",
  );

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
              {movies.length} {movies.length === 1 ? "result" : "results"}
            </span>
          </div>
        </header>

        <TitleSearchResults movies={movies} />
      </div>
    </main>
  );
}

export default SearchPage;
