import Image from "next/image";
import Link from "next/link";
import dayjs from "dayjs";
import { CalendarClock, CheckCircle2, Clapperboard, Clock } from "lucide-react";
import EpisodeProgressButton from "@/components/EpisodeProgressButton";
import RelativeDay from "@/components/RelativeDay";
import getImagePath from "@/lib/getImagePath";
import { episodeBadge, formatEpisodeCode } from "@/lib/episodes";
import { getTitlePath } from "@/lib/routes";
import type { CaughtUpItem, NextEpisodeItem, ScheduleItem } from "@/lib/up-next";
import { cn } from "@/lib/utils";

export function SectionHeading({ id, title, description, count }: { id: string; title: string; description?: string; count?: number }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 id={id} className="text-lg font-semibold tracking-[-0.01em] text-foreground">
          {title}
          {count !== undefined && <span className="ml-2 font-mono text-[13px] font-normal text-muted-foreground">{count}</span>}
        </h2>
        {description && <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>}
      </div>
    </div>
  );
}

function formatRuntime(minutes: number | null) {
  if (!minutes) return null;
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${minutes % 60 ? `${minutes % 60}m` : ""}`.trim() : `${minutes}m`;
}

/** Continue watching / new season card: the next episode with one-tap logging. */
export function NextEpisodeCard({ item, kind }: { item: NextEpisodeItem; kind: "continue" | "returning" }) {
  const href = getTitlePath("tv", item.title, item.showId);
  const code = formatEpisodeCode(item.position);
  // TMDB stills come in w300 or original only; w300 is soft on high-DPI
  // screens, so let the image optimizer scale the original down instead.
  const image = item.episode?.stillPath
    ? getImagePath(item.episode.stillPath, false, "original")
    : item.backdropPath
      ? getImagePath(item.backdropPath, false, "w780")
      : null;
  const runtime = formatRuntime(item.episode?.runtime ?? null);
  const seasonProgress = item.seasonEpisodeCount
    ? Math.round(((item.position.episode - 1) / item.seasonEpisodeCount) * 100)
    : null;

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border/70 bg-card/50 transition-colors hover:border-border sm:flex-row">
      <Link
        href={href}
        className="relative aspect-video w-full shrink-0 overflow-hidden bg-secondary sm:aspect-auto sm:w-[200px] lg:w-[220px]"
        aria-label={`${item.title} details`}
      >
        {image ? (
          <Image
            src={image}
            alt=""
            fill
            sizes="(min-width: 640px) 220px, 100vw"
            className="img-fade object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <span className="flex h-full min-h-[112px] items-center justify-center text-muted-foreground/50">
            <Clapperboard className="h-6 w-6" aria-hidden="true" />
          </span>
        )}
        <span className="absolute left-2.5 top-2.5 flex gap-1.5">
          {kind === "returning" && item.isSeasonStart && (
            <span className="rounded-full bg-signal px-2 py-0.5 text-[11px] font-medium text-black">New season</span>
          )}
          {kind === "returning" && !item.isSeasonStart && (
            <span className="rounded-full bg-signal px-2 py-0.5 text-[11px] font-medium text-black">New episodes</span>
          )}
          {kind === "continue" && item.isNew && (
            <span className="rounded-full bg-signal px-2 py-0.5 text-[11px] font-medium text-black">New</span>
          )}
        </span>
      </Link>

      <div className="flex min-w-0 flex-1 flex-col p-4">
        <Link href={href} className="truncate text-[15px] font-medium text-foreground hover:underline hover:underline-offset-4">
          {item.title}
        </Link>
        <p className="mt-1 truncate text-[13px] text-foreground/80">
          <span className="font-mono text-muted-foreground">{code}</span>
          {item.episode?.name && <span> · {item.episode.name}</span>}
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          {runtime && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {runtime}
            </span>
          )}
          {item.episode?.airDate && <span>Aired {dayjs(item.episode.airDate).format("MMM D, YYYY")}</span>}
          <span>{item.remaining > 1 ? `${item.remaining} episodes to go` : "Latest episode"}</span>
        </p>

        {seasonProgress !== null && (
          <div className="mt-3 flex items-center gap-2.5">
            <div
              className="h-[3px] flex-1 overflow-hidden rounded-full bg-secondary"
              role="progressbar"
              aria-label={`Season ${item.position.season} progress`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={seasonProgress}
            >
              <div className="h-full rounded-full bg-foreground/80" style={{ width: `${seasonProgress}%` }} />
            </div>
            <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
              {item.position.episode - 1}/{item.seasonEpisodeCount} S{item.position.season}
            </span>
          </div>
        )}

        <div className="mt-auto pt-4">
          <EpisodeProgressButton
            showId={item.showId}
            variant="primary"
            label="Mark watched"
            episodeCode={code}
            showTitle={item.title}
          />
        </div>
      </div>
    </article>
  );
}

/** Rows grouped under a date heading: "Tomorrow", "Friday", "Dec 3". */
export function ScheduleList({ items, today }: { items: ScheduleItem[]; today: string }) {
  const groups = new Map<string, ScheduleItem[]>();
  for (const item of items) groups.set(item.date, [...(groups.get(item.date) ?? []), item]);

  return (
    <ol className="space-y-6">
      {[...groups.entries()].map(([date, dayItems]) => {
        const day = dayjs(date);
        const sameYear = date.slice(0, 4) === today.slice(0, 4);
        const fallback = day.format(sameYear ? "ddd, MMM D" : "ddd, MMM D, YYYY");
        return (
          <li key={date}>
            <h3 className="mb-2 flex items-baseline gap-2 text-[13px]">
              <span className="font-medium text-foreground">
                <RelativeDay date={date} fallback={fallback} />
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">{day.format("MMM D")}</span>
            </h3>
            <ul className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/70 bg-card/40">
              {dayItems.map((item) => (
                <ScheduleRow key={`${item.mediaType}-${item.showId}`} item={item} />
              ))}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}

function ScheduleRow({ item }: { item: ScheduleItem }) {
  const href = getTitlePath(item.mediaType, item.title, item.showId);
  const badge = item.episode ? episodeBadge(item.episode) : "In theaters";
  return (
    <li className="flex items-center gap-3 p-3 sm:gap-4">
      <Link href={href} className="relative aspect-[2/3] w-10 shrink-0 overflow-hidden rounded-md bg-secondary ring-1 ring-inset ring-white/[0.06]">
        {item.posterPath && (
          <Image src={getImagePath(item.posterPath, false, "w92")} alt="" fill sizes="40px" className="object-cover" />
        )}
      </Link>
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 items-center gap-2">
          <Link href={href} className="truncate text-sm font-medium text-foreground hover:underline hover:underline-offset-4">
            {item.title}
          </Link>
          {badge && (
            <span className="shrink-0 rounded-full border border-signal/40 px-2 py-px text-[10px] font-medium uppercase tracking-wide text-signal">
              {badge}
            </span>
          )}
        </p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {item.episode ? (
            <>
              <span className="font-mono">{formatEpisodeCode(item.episode)}</span>
              {item.episode.name && !/^Episode \d+$/i.test(item.episode.name) && <span> · {item.episode.name}</span>}
              {item.isYourNext && <span className="text-foreground/80"> · your next episode</span>}
            </>
          ) : (
            "Movie release"
          )}
        </p>
      </div>
    </li>
  );
}

/** Longer-range list: season premieres and film releases by date. */
export function LaterList({ items, today }: { items: ScheduleItem[]; today: string }) {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => {
        const href = getTitlePath(item.mediaType, item.title, item.showId);
        const date = dayjs(item.date);
        const sameYear = item.date.slice(0, 4) === today.slice(0, 4);
        const what = item.episode
          ? item.episode.episode === 1
            ? item.episode.season === 1
              ? "Series premiere"
              : `Season ${item.episode.season} premiere`
            : `${formatEpisodeCode(item.episode)}`
          : "Movie release";
        return (
          <li key={`${item.mediaType}-${item.showId}`}>
            <Link
              href={href}
              className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card/40 p-3 transition-colors hover:border-border hover:bg-card"
            >
              <span className="relative aspect-[2/3] w-10 shrink-0 overflow-hidden rounded-md bg-secondary">
                {item.posterPath && (
                  <Image src={getImagePath(item.posterPath, false, "w92")} alt="" fill sizes="40px" className="object-cover" />
                )}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-foreground">{item.title}</span>
                <span className="mt-0.5 block truncate text-xs text-muted-foreground">{what}</span>
                <span className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-foreground/80">
                  <CalendarClock className="h-3 w-3" aria-hidden="true" />
                  <time dateTime={item.date}>{date.format(sameYear ? "MMM D" : "MMM D, YYYY")}</time>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function CaughtUpList({ items }: { items: CaughtUpItem[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item.showId}>
          <Link
            href={getTitlePath("tv", item.title, item.showId)}
            className="inline-flex max-w-full items-center gap-2 rounded-full border border-border/70 py-1.5 pl-2 pr-3.5 text-[13px] transition-colors hover:border-border hover:bg-card"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="truncate text-foreground">{item.title}</span>
            <span className="hidden truncate text-muted-foreground sm:inline">· {item.note}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
