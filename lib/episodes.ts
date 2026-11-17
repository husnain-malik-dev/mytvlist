/**
 * Episode math for Up Next. Pure functions with no imports so they can be
 * unit-tested directly (see tests/logic.test.js).
 *
 * A list entry stores progress as a single count ("14 episodes watched").
 * Using the show's season sizes we turn that into a position ("S2 E3") and
 * work out what has aired, what's next and what's coming.
 */

export type EpisodeInfo = {
  season: number;
  episode: number;
  name: string | null;
  airDate: string | null; // YYYY-MM-DD
  runtime: number | null;
  stillPath: string | null;
  /** TMDB episode_type: "standard" | "finale" | "mid_season" | ... */
  type: string | null;
};

export type SeasonSize = { season: number; episodeCount: number; airDate: string | null };

export type EpisodePosition = { season: number; episode: number };

/** Specials (season 0) and empty, announced-only seasons don't count. */
export function regularSeasons(seasons: SeasonSize[]): SeasonSize[] {
  return seasons
    .filter((season) => season.season > 0 && season.episodeCount > 0)
    .sort((a, b) => a.season - b.season);
}

export function countRegularEpisodes(seasons: SeasonSize[]): number {
  return regularSeasons(seasons).reduce((sum, season) => sum + season.episodeCount, 0);
}

/** Position of episode number `index` (1-based, across all seasons). */
export function locateEpisode(seasons: SeasonSize[], index: number): EpisodePosition | null {
  if (!Number.isFinite(index) || index < 1) return null;
  let before = 0;
  for (const season of regularSeasons(seasons)) {
    if (index <= before + season.episodeCount) {
      return { season: season.season, episode: index - before };
    }
    before += season.episodeCount;
  }
  return null;
}

/** Inverse of locateEpisode: how many episodes up to and including `position`. */
export function episodeIndex(seasons: SeasonSize[], position: EpisodePosition): number | null {
  let before = 0;
  for (const season of regularSeasons(seasons)) {
    if (season.season === position.season) {
      return position.episode >= 1 && position.episode <= season.episodeCount ? before + position.episode : null;
    }
    before += season.episodeCount;
  }
  return null;
}

export function formatEpisodeCode(position: EpisodePosition) {
  return `S${position.season} E${position.episode}`;
}

/** Whole days from `today` to `date` (both YYYY-MM-DD). Negative = in the past. */
export function daysBetween(today: string, date: string): number {
  const a = Date.parse(`${today}T00:00:00Z`);
  const b = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return Number.NaN;
  return Math.round((b - a) / 86_400_000);
}

export function isoDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

export type ShowSchedule = {
  seasons: SeasonSize[];
  lastEpisode: EpisodeInfo | null;
  nextEpisode: EpisodeInfo | null;
  /** TMDB status: "Returning Series" | "Ended" | "Canceled" | "In Production" | "Planned" | "Pilot" */
  status: string | null;
};

export type UpNextState =
  /** At least one aired episode is unwatched. */
  | { kind: "next"; position: EpisodePosition; airedCount: number; remaining: number; isSeasonStart: boolean }
  /** Watched everything that has aired; the show continues. */
  | { kind: "caught-up"; upcoming: EpisodeInfo | null }
  /** Watched everything and the show is over. */
  | { kind: "finished" }
  /** Not enough data from TMDB to say. */
  | { kind: "unknown" };

/** How many regular episodes have aired, based on TMDB's last aired episode. */
export function countAiredEpisodes(schedule: ShowSchedule, today: string): number {
  const last = schedule.lastEpisode;
  if (!last) return 0;
  const index = episodeIndex(schedule.seasons, last);
  if (index !== null) {
    // TMDB occasionally lists a "last" episode dated in the future; don't count it.
    if (last.airDate && daysBetween(today, last.airDate) > 0) return Math.max(0, index - 1);
    return index;
  }
  // Season sizes and last episode disagree (TMDB data still updating):
  // fall back to everything in earlier seasons plus the episode number.
  let before = 0;
  for (const season of regularSeasons(schedule.seasons)) {
    if (season.season >= last.season) break;
    before += season.episodeCount;
  }
  return before + last.episode;
}

export function getUpNextState(schedule: ShowSchedule, episodesWatched: number, today: string): UpNextState {
  if (regularSeasons(schedule.seasons).length === 0) return { kind: "unknown" };
  const watched = Math.max(0, Math.floor(episodesWatched || 0));
  const aired = countAiredEpisodes(schedule, today);

  if (watched < aired) {
    const position = locateEpisode(schedule.seasons, watched + 1);
    if (!position) return { kind: "unknown" };
    return {
      kind: "next",
      position,
      airedCount: aired,
      remaining: aired - watched,
      isSeasonStart: position.episode === 1,
    };
  }

  const upcoming =
    schedule.nextEpisode && (!schedule.nextEpisode.airDate || daysBetween(today, schedule.nextEpisode.airDate) >= 0)
      ? schedule.nextEpisode
      : null;
  if (upcoming) return { kind: "caught-up", upcoming };
  if (schedule.status === "Ended" || schedule.status === "Canceled") return { kind: "finished" };
  return { kind: "caught-up", upcoming: null };
}

/** "Premiere", "Finale" etc. for schedule badges. */
export function episodeBadge(episode: EpisodeInfo): string | null {
  if (episode.episode === 1) return episode.season === 1 ? "Series premiere" : "Season premiere";
  if (episode.type === "finale") return "Finale";
  if (episode.type === "mid_season") return "Mid-season finale";
  return null;
}

/**
 * A returning show whose current season premiered recently (season 2+ whose
 * first episode aired within `withinDays`). Uses the season's premiere date,
 * so a show four episodes into a new season still counts.
 */
export function seasonJustStarted(
  lastEpisode: EpisodeInfo | null,
  seasons: SeasonSize[],
  today: string,
  { withinDays = 45 }: { withinDays?: number } = {},
): boolean {
  if (!lastEpisode || lastEpisode.season < 2) return false;
  const premiere = seasons.find((season) => season.season === lastEpisode.season)?.airDate;
  if (!premiere) return false;
  const age = daysBetween(premiere, today);
  return Number.isFinite(age) && age >= 0 && age <= withinDays;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Dec 16", or "Mar 3, 2027" when the year differs from today's. */
export function formatShortDate(iso: string, today: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso;
  const label = `${MONTHS[month - 1]} ${day}`;
  return iso.slice(0, 4) === today.slice(0, 4) ? label : `${label}, ${year}`;
}

/** Strictly after today and at most `withinDays` away. */
export function isUpcoming(date: string | null | undefined, today: string, withinDays: number): boolean {
  if (!date) return false;
  const days = daysBetween(today, date);
  return Number.isFinite(days) && days > 0 && days <= withinDays;
}
