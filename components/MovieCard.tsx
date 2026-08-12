import getImagePath from "@/lib/getImagePath";
import { Movie } from "@/typings";
import Image from "next/image";
import { Star } from "lucide-react";

interface MovieCardProps {
  movie: Movie;
}

function MovieCard({ movie }: MovieCardProps) {
  const title = movie.title || movie.name || "Untitled";
  const imageUrl = getImagePath(movie.poster_path || movie.backdrop_path);
  const year = movie.release_date?.slice(0, 4) || movie.first_air_date?.slice(0, 4);

  return (
    <article className="group relative overflow-hidden rounded-2xl bg-card shadow-[0_12px_30px_rgba(0,0,0,0.18)] transition duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(0,0,0,0.34)] focus-within:-translate-y-1">
      <div className="relative aspect-[2/3] overflow-hidden">
        <Image
          className="object-cover transition duration-500 group-hover:scale-105"
          src={imageUrl}
          alt={`${title} poster`}
          fill
          sizes="(max-width: 639px) 42vw, (max-width: 1023px) 25vw, (max-width: 1279px) 18vw, 15vw"
          placeholder="blur"
          blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R+IRjWjBqO6O2mhP//Z"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/5 to-transparent opacity-80 transition-opacity group-hover:opacity-100" />
        <div className="absolute inset-x-0 bottom-0 translate-y-0 p-3.5 opacity-100 transition duration-300 sm:translate-y-1 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-within:translate-y-0 sm:group-focus-within:opacity-100">
          <h3 className="line-clamp-2 text-sm font-extrabold leading-tight text-white">
            {title}
          </h3>
          <div className="mt-2 flex items-center gap-2 text-[11px] font-semibold text-white/70">
            {year && <span>{year}</span>}
            {movie.vote_average > 0 && (
              <span className="flex items-center gap-1 text-primary">
                <Star className="h-3 w-3 fill-current" />
                {movie.vote_average.toFixed(1)}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="min-h-2 pt-2 sm:min-h-0 sm:pt-0" aria-hidden="true" />
    </article>
  );
}

export default MovieCard;
