import Image from "next/image";
import { Star } from "lucide-react";
import getImagePath from "@/lib/getImagePath";
import { Movie } from "@/typings";

/** Poster card: the artwork does the talking, with quiet metadata underneath. */
function MovieCard({ movie }: { movie: Movie }) {
  const title = movie.title || movie.name || "Untitled";
  const imagePath = movie.poster_path || movie.backdrop_path;
  const year = (movie.release_date || movie.first_air_date)?.slice(0, 4);

  return (
    <article className="group">
      <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-secondary ring-1 ring-inset ring-white/[0.06]">
        {imagePath && (
          <Image
            className="img-fade object-cover transition-[transform,filter] duration-700 ease-out group-hover:scale-[1.03] group-hover:brightness-110"
            src={getImagePath(imagePath, false, "w500")}
            alt={`${title} poster`}
            fill
            sizes="(max-width: 639px) 42vw, (max-width: 1023px) 25vw, (max-width: 1279px) 18vw, 15vw"
          />
        )}
      </div>
      <div className="mt-2.5 px-0.5">
        <h3 className="truncate text-[13px] font-medium text-foreground/90 transition-colors group-hover:text-foreground">
          {title}
        </h3>
        <p className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
          {year && <span>{year}</span>}
          {movie.vote_average > 0 && (
            <span className="inline-flex items-center gap-1 text-rating/90">
              <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
              {movie.vote_average.toFixed(1)}
            </span>
          )}
        </p>
      </div>
    </article>
  );
}

export default MovieCard;
