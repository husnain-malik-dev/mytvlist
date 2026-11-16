import { ArrowUpRight, Film, ListVideo, Star, Tv } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import DeleteWatchlistItem from "@/components/DeleteWatchlistItem";
import EpisodeProgressButton from "@/components/EpisodeProgressButton";
import getImagePath from "@/lib/getImagePath";
import { getTitlePath, type MediaType } from "@/lib/routes";
import { WATCH_STATUS_LABELS, type WatchStatus } from "@/lib/watchlist";

export type WatchlistEntry = {
  id: string;
  mediaType: MediaType | null;
  showId: string;
  status: WatchStatus;
  showRating: number | null;
  episodesWatched: number | null;
  totalEpisodes: number | null;
  title: string | null;
  posterPath: string | null;
  releaseYear: number | null;
};

type WatchlistItemProps = {
  entry: WatchlistEntry;
  position: number;
  canManage: boolean;
};

const statusStyles: Record<WatchStatus, string> = {
  WATCHING: "border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-400",
  PLAN_TO_WATCH: "border-border bg-secondary text-muted-foreground",
  COMPLETED: "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  ON_HOLD: "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  DROPPED: "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400",
};

function WatchlistItem({ entry, position, canManage }: WatchlistItemProps) {
  const title = entry.title || "Unavailable title";
  const isTv = entry.mediaType === "tv";
  const titleHref = entry.title && entry.mediaType ? getTitlePath(entry.mediaType, title, entry.showId) : null;
  const watched = entry.episodesWatched ?? 0;
  const total = entry.totalEpisodes;
  const progressPercent = total ? Math.min(100, Math.round((watched / total) * 100)) : null;
  const canAddEpisode =
    canManage && isTv && entry.status !== "COMPLETED" && entry.status !== "DROPPED" && (!total || watched < total);

  const content = (
    <>
      <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-xl bg-secondary sm:h-32 sm:w-[5.5rem]">
        {entry.posterPath ? (
          <Image
            src={getImagePath(entry.posterPath, false, "w185")}
            alt={`${title} poster`}
            fill
            sizes="(max-width: 639px) 80px, 88px"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs font-bold text-muted-foreground">N/A</div>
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
          <span className={`rounded border px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.14em] ${statusStyles[entry.status]}`}>
            {WATCH_STATUS_LABELS[entry.status]}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            {isTv ? <Tv className="h-3.5 w-3.5" /> : <Film className="h-3.5 w-3.5" />}
            {isTv ? "TV series" : "Movie"}
          </span>
          {entry.releaseYear && (
            <>
              <span aria-hidden="true" className="text-border">•</span>
              <span>{entry.releaseYear}</span>
            </>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold">
          <span className="inline-flex items-center gap-1 text-primary">
            <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            {entry.showRating ? `${entry.showRating}/10` : "Not rated"}
          </span>
          {isTv && (entry.episodesWatched !== null || total) ? (
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <ListVideo className="h-3.5 w-3.5" />
              {watched}
              {total ? ` / ${total}` : ""} episodes
            </span>
          ) : null}
        </div>

        {progressPercent !== null && (
          <div
            className="mt-2 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-secondary"
            role="progressbar"
            aria-label="Episodes watched"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercent}
          >
            <div className="h-full rounded-full bg-primary" style={{ width: `${progressPercent}%` }} />
          </div>
        )}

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
    <article className="group relative flex min-w-0 flex-col gap-3 rounded-2xl border border-border/70 bg-card/60 p-3 shadow-[0_12px_30px_rgba(0,0,0,0.12)] transition duration-300 hover:-translate-y-0.5 hover:border-primary/35 hover:bg-card hover:shadow-[0_18px_38px_rgba(0,0,0,0.22)] sm:p-4">
      {titleHref ? (
        <Link href={titleHref} className="flex min-w-0 flex-1 gap-3 sm:gap-4">
          {content}
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 gap-3 sm:gap-4">{content}</div>
      )}

      {canAddEpisode && entry.mediaType && (
        <div className="pl-[5.75rem] sm:pl-[6.5rem]">
          <EpisodeProgressButton showId={entry.showId} />
        </div>
      )}

      {canManage && (
        <div className="absolute right-3 top-3 sm:right-4 sm:top-4">
          <DeleteWatchlistItem mediaType={entry.mediaType || ""} showId={entry.showId} title={title} />
        </div>
      )}
    </article>
  );
}

export default WatchlistItem;
