import Image from "next/image";
import Link from "next/link";
import { Star, User } from "lucide-react";
import getImagePath from "@/lib/getImagePath";
import { getTitlePath } from "@/lib/routes";
import { Cast, Movie } from "@/typings";

const ShowDetailCard = ({ item }: { item: Movie | Cast }) => {
  const isCastMember = "character" in item && !item.title;
  const title = item.title || item.name || "Untitled";
  const movieItem = item as Movie;
  const imagePath = isCastMember ? item.profile_path : movieItem.poster_path || movieItem.backdrop_path;

  const artwork = (
    <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-secondary ring-1 ring-inset ring-white/[0.06]">
      {imagePath ? (
        <Image
          className="img-fade object-cover transition-[transform,filter] duration-700 ease-out group-hover:scale-[1.03] group-hover:brightness-110"
          src={getImagePath(imagePath, false, "w185")}
          alt={isCastMember ? title : `${title} poster`}
          fill
          sizes="160px"
        />
      ) : (
        <div className="flex h-full items-center justify-center text-muted-foreground/50">
          <User className="h-8 w-8" aria-hidden="true" />
        </div>
      )}
    </div>
  );

  if (isCastMember) {
    return (
      <div className="group w-[118px] shrink-0 snap-start sm:w-[140px]">
        {artwork}
        <p className="mt-2.5 truncate px-0.5 text-[13px] font-medium text-foreground/90">{title}</p>
        {item.character && <p className="mt-0.5 truncate px-0.5 text-xs text-muted-foreground">{item.character}</p>}
      </div>
    );
  }

  const year = (movieItem.release_date || movieItem.first_air_date)?.slice(0, 4);

  return (
    <Link
      href={getTitlePath(item.name ? "tv" : "movie", item.name ?? item.title, item.id)}
      className="group w-[132px] shrink-0 snap-start rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-[160px]"
    >
      {artwork}
      <p className="mt-2.5 truncate px-0.5 text-[13px] font-medium text-foreground/90 transition-colors group-hover:text-foreground">{title}</p>
      <p className="mt-0.5 flex items-center gap-2 px-0.5 font-mono text-[11px] text-muted-foreground">
        {year && <span>{year}</span>}
        {movieItem.vote_average > 0 && (
          <span className="inline-flex items-center gap-1 text-rating/90">
            <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
            {movieItem.vote_average.toFixed(1)}
          </span>
        )}
      </p>
    </Link>
  );
};

export default ShowDetailCard;
