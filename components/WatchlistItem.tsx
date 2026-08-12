import { ArrowUpRight, Film, ListVideo, Star, Tv } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import DeleteWatchlistItem from "@/components/DeleteWatchlistItem";
import getImagePath from "@/lib/getImagePath";
import { getTitlePath, type MediaType } from "@/lib/routes";
import { ShowDetails } from "@/typings";

export type WatchlistEntry = {
  id: string;
  userId: string;
  mediaType: MediaType | null;
  showId: string;
  showRating: number;
  details: ShowDetails | null;
};

type WatchlistItemProps = {
  entry: WatchlistEntry;
  position: number;
  canManage: boolean;
};

function WatchlistItem({ entry, position, canManage }: WatchlistItemProps) {
  const title = entry.details?.title || entry.details?.name || "Unavailable title";
  const imagePath = entry.details?.poster_path;
  const releaseDate = entry.details?.release_date || entry.details?.first_air_date;
  const year = releaseDate?.slice(0, 4);
  const isTv = entry.mediaType === "tv";
  const titleHref =
    entry.details && entry.mediaType
      ? getTitlePath(entry.mediaType, title, entry.showId)
      : null;

  const content = (
    <>
      <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-xl bg-secondary sm:h-32 sm:w-[5.5rem]">
        {imagePath ? (
          <Image
            src={getImagePath(imagePath, false, "w185")}
            alt={`${title} poster`}
            fill
            sizes="(max-width: 639px) 80px, 88px"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs font-bold text-muted-foreground">
            N/A
          </div>
        )}
        <span className="absolute left-1.5 top-1.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
          #{position}
        </span>
      </div>

      <div className="min-w-0 flex-1 py-0.5 pr-8">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="min-w-0 truncate text-base font-extrabold leading-tight text-foreground transition-colors group-hover:text-primary sm:text-lg">
            {title}
          </h3>
          <span className="rounded border border-primary/35 bg-primary/10 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.14em] text-primary">
            {isTv ? "TV" : "Movie"}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            {isTv ? <Tv className="h-3.5 w-3.5" /> : <Film className="h-3.5 w-3.5" />}
            {isTv ? "TV series" : "Feature film"}
          </span>
          {year && (
            <>
              <span aria-hidden="true" className="text-border">
                •
              </span>
              <span>{year}</span>
            </>
          )}
          {entry.details?.status && (
            <>
              <span aria-hidden="true" className="text-border">
                •
              </span>
              <span>{entry.details.status}</span>
            </>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold">
          <span className="inline-flex items-center gap-1 text-primary">
            <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            Your score {entry.showRating}/10
          </span>
          {entry.details?.vote_average ? (
            <span className="text-muted-foreground">
              TMDB {entry.details.vote_average.toFixed(1)}
            </span>
          ) : null}
          {isTv && entry.details?.number_of_episodes ? (
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <ListVideo className="h-3.5 w-3.5" />
              {entry.details.number_of_episodes} episodes
            </span>
          ) : null}
        </div>

        {titleHref && (
          <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground transition-colors group-hover:text-primary">
            Open title
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        )}
      </div>
    </>
  );

  return (
    <article className="group relative flex min-w-0 gap-3 rounded-2xl border border-border/70 bg-card/60 p-3 shadow-[0_12px_30px_rgba(0,0,0,0.12)] transition duration-300 hover:-translate-y-0.5 hover:border-primary/35 hover:bg-card hover:shadow-[0_18px_38px_rgba(0,0,0,0.22)] sm:gap-4 sm:p-4">
      {titleHref ? (
        <Link href={titleHref} className="flex min-w-0 flex-1 gap-3 sm:gap-4">
          {content}
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 gap-3 sm:gap-4">{content}</div>
      )}

      {canManage && (
        <div className="absolute right-3 top-3 sm:right-4 sm:top-4">
          <DeleteWatchlistItem
            mediaType={entry.mediaType || ""}
            showId={entry.showId}
            title={title}
          />
        </div>
      )}
    </article>
  );
}

export default WatchlistItem;
