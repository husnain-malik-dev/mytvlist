import Image from "next/image";
import Link from "next/link";
import { Clapperboard, Star } from "lucide-react";
import getImagePath from "@/lib/getImagePath";
import { getTitlePath } from "@/lib/routes";
import { Movie } from "@/typings";

export function TitleSearchResultRow({ movie }: { movie: Movie }) {
  const title = movie.title || movie.name || "Untitled";
  const mediaType = movie.media_type === "tv" ? "tv" : "movie";
  const year = (mediaType === "tv" ? movie.first_air_date : movie.release_date)?.slice(0, 4);
  const imagePath = movie.poster_path || movie.backdrop_path;

  return (
    <Link
      href={getTitlePath(mediaType, title, movie.id)}
      className="group -mx-3 flex gap-4 rounded-2xl p-3 transition-colors duration-200 hover:bg-card focus-visible:bg-card focus-visible:outline-none sm:gap-5"
    >
      <div className="relative h-[108px] w-[72px] shrink-0 overflow-hidden rounded-lg bg-secondary ring-1 ring-inset ring-white/[0.06] sm:h-[120px] sm:w-20">
        {imagePath ? (
          <Image
            src={getImagePath(imagePath, false, "w185")}
            alt={`${title} poster`}
            fill
            sizes="80px"
            className="img-fade object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground/50">
            <Clapperboard className="h-6 w-6" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1 py-1">
        <h2 className="truncate text-[15px] font-medium text-foreground">{title}</h2>
        <p className="mt-1 flex flex-wrap items-center gap-x-2.5 font-mono text-xs text-muted-foreground">
          <span className="font-sans">{mediaType === "tv" ? "Series" : "Movie"}</span>
          {year && <span>{year}</span>}
          {movie.vote_average > 0 && (
            <span className="inline-flex items-center gap-1 text-rating">
              <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
              {movie.vote_average.toFixed(1)}
            </span>
          )}
        </p>
        <p className="mt-2 line-clamp-2 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
          {movie.overview || "No synopsis is available for this title yet."}
        </p>
      </div>
    </Link>
  );
}

export function TitleSearchResults({ movies }: { movies: Movie[] }) {
  if (movies.length === 0) {
    return (
      <section className="py-24 text-center">
        <h2 className="text-lg font-medium text-foreground">No titles found</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          Try a broader title, a different spelling, or another movie or show.
        </p>
      </section>
    );
  }

  return (
    <section className="mt-4 flex flex-col gap-1">
      {movies.map((movie) => (
        <TitleSearchResultRow key={`${movie.media_type || "title"}-${movie.id}`} movie={movie} />
      ))}
    </section>
  );
}
