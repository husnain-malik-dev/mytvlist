import Image from "next/image";
import Link from "next/link";
import { CalendarClock, Clapperboard, MessageSquareText, PlayCircle, Star } from "lucide-react";
import DeleteWatchlistItem from "@/components/DeleteWatchlistItem";
import EpisodeProgressButton from "@/components/EpisodeProgressButton";
import getImagePath from "@/lib/getImagePath";
import { getTitlePath, type MediaType } from "@/lib/routes";
import { WATCH_STATUS_LABELS, type WatchStatus } from "@/lib/watchlist";
import { cn } from "@/lib/utils";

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
  /** From the shared title cache: what's next for this show. */
  upNext?: { kind: "next" | "returning" | "upcoming"; code: string; text: string } | null;
  /** The member has written a review of this title. */
  reviewed?: boolean;
};

type WatchlistItemProps = {
  entry: WatchlistEntry;
  position: number;
  canManage: boolean;
};

/** "Watching" gets the brand's on-air dot; everything else stays neutral. */
const statusDot: Record<WatchStatus, string> = {
  WATCHING: "bg-signal",
  PLAN_TO_WATCH: "bg-muted-foreground/40",
  COMPLETED: "bg-foreground/80",
  ON_HOLD: "bg-muted-foreground/70",
  DROPPED: "bg-transparent ring-1 ring-inset ring-muted-foreground/60",
};

export function StatusLabel({ status, className }: { status: WatchStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs text-muted-foreground", className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", statusDot[status])} aria-hidden="true" />
      {WATCH_STATUS_LABELS[status]}
    </span>
  );
}

function WatchlistItem({ entry, canManage }: WatchlistItemProps) {
  const title = entry.title || "Unavailable title";
  const isTv = entry.mediaType === "tv";
  const titleHref = entry.title && entry.mediaType ? getTitlePath(entry.mediaType, title, entry.showId) : null;
  const watched = entry.episodesWatched ?? 0;
  const total = entry.totalEpisodes;
  const progressPercent = isTv && total ? Math.min(100, Math.round((watched / total) * 100)) : null;
  const upNext = entry.upNext ?? null;
  const hasAiredNext = upNext?.kind === "next" || upNext?.kind === "returning";
  const canAddEpisode =
    canManage &&
    isTv &&
    entry.status !== "DROPPED" &&
    (hasAiredNext || (entry.status !== "COMPLETED" && upNext?.kind !== "upcoming" && (!total || watched < total)));

  const body = (
    <>
      <div className="relative aspect-[2/3] w-[72px] shrink-0 overflow-hidden rounded-lg bg-secondary ring-1 ring-inset ring-white/[0.06] sm:w-20">
        {entry.posterPath ? (
          <Image
            src={getImagePath(entry.posterPath, false, "w185")}
            alt={`${title} poster`}
            fill
            sizes="80px"
            className="img-fade object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground/50">
            <Clapperboard className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1 py-0.5">
        <h3 className="truncate pr-8 text-[15px] font-medium text-foreground">{title}</h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-2.5 font-mono text-xs text-muted-foreground">
          <span className="font-sans">{isTv ? "Series" : "Movie"}</span>
          {entry.releaseYear && <span>{entry.releaseYear}</span>}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
          <StatusLabel status={entry.status} />
          {entry.showRating ? (
            <span className="inline-flex items-center gap-1 font-mono text-xs text-rating">
              <Star className="h-3 w-3 fill-current" aria-hidden="true" />
              <span>
                {entry.showRating}
                <span className="text-muted-foreground">/10</span>
              </span>
            </span>
          ) : (
            <span className="text-xs text-muted-foreground/70">Not rated</span>
          )}
          {entry.reviewed && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <MessageSquareText className="h-3 w-3" aria-hidden="true" />
              Reviewed
            </span>
          )}
        </div>

        {isTv && (entry.episodesWatched !== null || total) ? (
          <div className="mt-3 flex items-center gap-3">
            {progressPercent !== null && (
              <div
                className="h-[3px] w-full max-w-[180px] overflow-hidden rounded-full bg-secondary"
                role="progressbar"
                aria-label="Episodes watched"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPercent}
              >
                <div className="h-full rounded-full bg-foreground/80 transition-[width] duration-700 ease-out" style={{ width: `${progressPercent}%` }} />
              </div>
            )}
            <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
              {watched}
              {total ? `/${total}` : ""} ep
            </span>
          </div>
        ) : null}

        {upNext && (
          <p
            className={cn(
              "mt-2 inline-flex items-center gap-1.5 text-xs",
              upNext.kind === "upcoming" ? "text-muted-foreground" : "text-foreground/85",
            )}
          >
            {upNext.kind === "upcoming" ? (
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <PlayCircle className="h-3.5 w-3.5 text-signal" aria-hidden="true" />
            )}
            {upNext.text}
          </p>
        )}
      </div>
    </>
  );

  return (
    <article className="group relative min-w-0 rounded-2xl border border-border/70 bg-card/50 p-3 transition-colors duration-200 hover:border-border hover:bg-card sm:p-4">
      {titleHref ? (
        <Link href={titleHref} className="flex min-w-0 gap-4 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60">
          {body}
        </Link>
      ) : (
        <div className="flex min-w-0 gap-4">{body}</div>
      )}

      {canAddEpisode && entry.mediaType && (
        <div className="mt-3 pl-[88px] sm:pl-24">
          <EpisodeProgressButton
            showId={entry.showId}
            showTitle={title}
            episodeCode={hasAiredNext ? upNext?.code : undefined}
            label={hasAiredNext && upNext ? `Watched ${upNext.code}` : "Watched next episode"}
          />
        </div>
      )}

      {canManage && (
        <div className="absolute right-3 top-3 opacity-100 transition-opacity duration-200 sm:right-4 sm:top-4 md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
          <DeleteWatchlistItem mediaType={entry.mediaType || ""} showId={entry.showId} title={title} />
        </div>
      )}
    </article>
  );
}

export default WatchlistItem;
