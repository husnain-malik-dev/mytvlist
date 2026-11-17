import {
  daysBetween,
  getUpNextState,
  type EpisodeInfo,
  type EpisodePosition,
} from "@/lib/episodes";
import { findEpisode, snapshotKey, type MovieSnapshot, type SnapshotRequest, type TitleSnapshot, type TvSnapshot } from "@/lib/title-cache";
import type { WatchStatus } from "@/lib/watchlist";

/** A list row as Up Next needs it. */
export type TrackedTitle = {
  mediaType: "tv" | "movie";
  showId: string;
  status: WatchStatus;
  episodesWatched: number | null;
  title: string | null;
  posterPath: string | null;
  releaseYear: number | null;
  updatedAt: Date;
};

type TitleBase = {
  showId: string;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
};

export type NextEpisodeItem = TitleBase & {
  position: EpisodePosition;
  episode: EpisodeInfo | null;
  /** Aired episodes still to watch, including this one. */
  remaining: number;
  seasonEpisodeCount: number | null;
  /** Aired in the last week. */
  isNew: boolean;
  isSeasonStart: boolean;
};

export type ScheduleItem = TitleBase & {
  mediaType: "tv" | "movie";
  date: string;
  episode: EpisodeInfo | null;
  /** The viewer is up to date and this is literally their next episode. */
  isYourNext: boolean;
};

export type CaughtUpItem = TitleBase & { note: string };

export type UpNextView = {
  continueWatching: NextEpisodeItem[];
  newSeasons: NextEpisodeItem[];
  schedule: ScheduleItem[];
  later: ScheduleItem[];
  caughtUp: CaughtUpItem[];
};

export const SCHEDULE_WINDOW_DAYS = 30;
const NEW_EPISODE_DAYS = 7;

const STATUS_PRIORITY: Record<WatchStatus, number> = {
  WATCHING: 0,
  COMPLETED: 1,
  ON_HOLD: 2,
  PLAN_TO_WATCH: 3,
  DROPPED: 9,
};

/** Which titles to load, most important first (they get refreshed first). */
export function buildSnapshotRequests(titles: TrackedTitle[], today: string): SnapshotRequest[] {
  const currentYear = Number(today.slice(0, 4));
  return titles
    .filter((title) => title.status !== "DROPPED")
    .filter(
      (title) =>
        title.mediaType === "tv" ||
        (title.status === "PLAN_TO_WATCH" || title.status === "WATCHING") &&
          (title.releaseYear === null || title.releaseYear >= currentYear - 1),
    )
    .sort(
      (a, b) =>
        (a.mediaType === "tv" ? 0 : 10) + STATUS_PRIORITY[a.status] - ((b.mediaType === "tv" ? 0 : 10) + STATUS_PRIORITY[b.status]) ||
        b.updatedAt.getTime() - a.updatedAt.getTime(),
    )
    .map((title) => ({
      mediaType: title.mediaType,
      showId: title.showId,
      wantSeason:
        title.mediaType === "tv"
          ? (snapshot: TvSnapshot) => {
              if (!hasKnownProgress(title.status, title.episodesWatched)) return null;
              const state = getUpNextState(snapshot, title.episodesWatched ?? 0, today);
              return state.kind === "next" ? state.position.season : null;
            }
          : undefined,
    }));
}

function baseFor(title: TrackedTitle, snapshot: TitleSnapshot): TitleBase {
  return {
    showId: title.showId,
    title: title.title || snapshot.title || "Untitled",
    posterPath: title.posterPath || snapshot.posterPath,
    backdropPath: snapshot.backdropPath,
  };
}

function isWithin(today: string, date: string | null | undefined, from: number, to: number) {
  if (!date) return false;
  const days = daysBetween(today, date);
  return Number.isFinite(days) && days >= from && days <= to;
}

export function buildUpNextView(
  titles: TrackedTitle[],
  snapshots: Map<string, TitleSnapshot>,
  today: string,
): UpNextView {
  const view: UpNextView = { continueWatching: [], newSeasons: [], schedule: [], later: [], caughtUp: [] };
  const byRecent = [...titles].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

  for (const title of byRecent) {
    if (title.status === "DROPPED") continue;
    const snapshot = snapshots.get(snapshotKey(title.mediaType, title.showId));
    if (!snapshot) continue;
    const base = baseFor(title, snapshot);

    if (snapshot.kind === "tv") {
      addTv(view, title, snapshot, base, today);
    } else {
      addMovie(view, title, snapshot, base, today);
    }
  }

  const byDate = (a: ScheduleItem, b: ScheduleItem) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title);
  view.schedule.sort(byDate);
  view.later.sort(byDate);
  // Most recently aired first: the freshest return is the most relevant.
  view.newSeasons.sort((a, b) => (b.episode?.airDate ?? "").localeCompare(a.episode?.airDate ?? ""));
  return view;
}

/**
 * Completed entries saved before episode tracking existed have no count. We
 * can't tell what they've seen, so they never show as "new episodes".
 */
export function hasKnownProgress(status: WatchStatus, episodesWatched: number | null) {
  return !(status === "COMPLETED" && episodesWatched === null);
}

function addTv(view: UpNextView, title: TrackedTitle, snapshot: TvSnapshot, base: TitleBase, today: string) {
  const state = hasKnownProgress(title.status, title.episodesWatched)
    ? getUpNextState(snapshot, title.episodesWatched ?? 0, today)
    : ({ kind: "unknown" } as const);
  const upcoming = snapshot.nextEpisode;

  if (state.kind === "next" && (title.status === "WATCHING" || title.status === "COMPLETED")) {
    const episode = findEpisode(snapshot, state.position.season, state.position.episode);
    const item: NextEpisodeItem = {
      ...base,
      position: state.position,
      episode,
      remaining: state.remaining,
      seasonEpisodeCount: snapshot.seasons.find((season) => season.season === state.position.season)?.episodeCount ?? null,
      isNew: isWithin(today, episode?.airDate, -NEW_EPISODE_DAYS, 0),
      isSeasonStart: state.isSeasonStart,
    };
    // A completed show with unwatched aired episodes = it came back.
    (title.status === "WATCHING" ? view.continueWatching : view.newSeasons).push(item);
  }

  if (upcoming?.airDate && daysBetween(today, upcoming.airDate) >= 0) {
    const item: ScheduleItem = {
      ...base,
      mediaType: "tv",
      date: upcoming.airDate,
      episode: upcoming,
      isYourNext: state.kind === "caught-up",
    };
    (daysBetween(today, upcoming.airDate) <= SCHEDULE_WINDOW_DAYS ? view.schedule : view.later).push(item);
  } else if (title.status === "WATCHING" && (state.kind === "caught-up" || state.kind === "finished")) {
    view.caughtUp.push({
      ...base,
      note: state.kind === "finished" ? "Every episode watched. The show has ended." : "No new episodes announced yet",
    });
  }
}

function addMovie(view: UpNextView, title: TrackedTitle, snapshot: MovieSnapshot, base: TitleBase, today: string) {
  const releaseDate = snapshot.releaseDate;
  if (releaseDate && daysBetween(today, releaseDate) > 0) {
    const item: ScheduleItem = { ...base, mediaType: "movie", date: releaseDate, episode: null, isYourNext: false };
    (daysBetween(today, releaseDate) <= SCHEDULE_WINDOW_DAYS ? view.schedule : view.later).push(item);
  }
}
