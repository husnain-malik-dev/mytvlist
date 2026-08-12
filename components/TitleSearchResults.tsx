import { ArrowUpRight, Clapperboard, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import getImagePath from "@/lib/getImagePath";
import { getTitlePath } from "@/lib/routes";
import { Movie } from "@/typings";

export function TitleSearchResultRow({ movie }: { movie: Movie }) {
  const title = movie.title || movie.name || "Untitled";
  const mediaType = movie.media_type === "tv" ? "tv" : "movie";
  const year = (
    mediaType === "tv" ? movie.first_air_date : movie.release_date
  )?.slice(0, 4);
  const imagePath = movie.poster_path || movie.backdrop_path;
  const rating = movie.vote_average > 0 ? movie.vote_average.toFixed(1) : "NR";
  const voteCount = movie.vote_count > 0 ? movie.vote_count.toLocaleString() : null;

  return (
    <Link
      href={getTitlePath(mediaType, title, movie.id)}
      className="group block p-3 transition-colors hover:bg-secondary/45 sm:p-5"
    >
      <article className="flex gap-4 sm:gap-5">
        <div className="relative h-32 w-[5.5rem] shrink-0 overflow-hidden rounded-xl bg-secondary sm:h-36 sm:w-24">
          {imagePath ? (
            <Image
              src={getImagePath(imagePath, false, "w185")}
              alt={`${title} poster`}
              fill
              sizes="(max-width: 639px) 88px, 96px"
              className="object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <Clapperboard className="h-7 w-7" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 py-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="min-w-0 text-base font-extrabold leading-tight text-foreground transition-colors group-hover:text-primary sm:text-lg">
              {title}
            </h2>
            <span className="rounded border border-primary/35 bg-primary/10 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.14em] text-primary">
              {mediaType === "tv" ? "TV" : "Movie"}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-muted-foreground">
            <span>{year || "Release date TBA"}</span>
            <span aria-hidden="true" className="text-border">
              •
            </span>
            <span className="inline-flex items-center gap-1 text-primary">
              <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              {rating}
            </span>
            {voteCount && (
              <>
                <span aria-hidden="true" className="text-border">
                  •
                </span>
                <span>{voteCount} votes</span>
              </>
            )}
          </div>

          <p className="mt-2 line-clamp-2 max-w-3xl text-xs leading-5 text-muted-foreground sm:text-sm">
            {movie.overview || "No synopsis is available for this title yet."}
          </p>

          <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground transition-colors group-hover:text-primary">
            View details
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>

        <ArrowUpRight
          className="mt-1 hidden h-5 w-5 shrink-0 text-muted-foreground/50 transition-colors group-hover:text-primary sm:block"
          aria-hidden="true"
        />
      </article>
    </Link>
  );
}

export function TitleSearchResults({ movies }: { movies: Movie[] }) {
  if (movies.length === 0) {
    return (
      <section className="mt-6 rounded-2xl border border-dashed border-border bg-card/35 px-6 py-16 text-center">
        <Clapperboard className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
        <h2 className="mt-4 text-lg font-extrabold text-foreground">
          No titles found
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Try a broader title, spelling, or another movie or TV show.
        </p>
      </section>
    );
  }

  return (
    <section className="mt-6 overflow-hidden rounded-2xl border border-border/70 bg-card/35 shadow-[0_18px_50px_rgba(0,0,0,0.16)]">
      <div className="flex items-center justify-between border-b border-border/70 px-4 py-3 sm:px-5">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-foreground">
          All titles
        </p>
        <p className="text-[11px] font-semibold text-muted-foreground">
          Sorted by relevance
        </p>
      </div>
      <div className="divide-y divide-border/70">
        {movies.map((movie) => (
          <TitleSearchResultRow
            key={`${movie.media_type || "title"}-${movie.id}`}
            movie={movie}
          />
        ))}
      </div>
    </section>
  );
}
