import { daysFromNow, discoverTv, getShowById } from "@/lib/getMovies";
import { isoDay, seasonJustStarted } from "@/lib/episodes";
import { logger } from "@/lib/logger";
import type { MediaType } from "@/lib/routes";
import { loadTitleSnapshots, snapshotKey } from "@/lib/title-cache";
import type { Movie } from "@/typings";

export const HERO_SLIDES = 5;
/** Below this, a TMDB score is too noisy to show. */
export const MIN_VOTES_FOR_SCORE = 50;
const MAX_NOTEWORTHY_SEASON = 10;

export type HeroSlide = {
  rank: number;
  mediaType: MediaType;
  id: number;
  title: string;
  year: string | null;
  overview: string;
  backdropPath: string;
  voteAverage: number | null;
  genres: string[];
  /** "2h 13m" for movies, "3 seasons" for series. */
  lengthLabel: string | null;
};

/** TMDB genre names, shortened for a one-line meta row. */
const GENRE_SHORT: Record<string, string> = {
  "Science Fiction": "Sci-Fi",
  "Sci-Fi & Fantasy": "Sci-Fi & Fantasy",
  "Action & Adventure": "Action",
  "War & Politics": "War",
  "TV Movie": "TV movie",
};

function formatRuntime(minutes?: number) {
  if (!minutes) return null;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours ? `${hours}h${rest ? ` ${rest}m` : ""}` : `${rest}m`;
}

/** Top trending titles with genres and runtime/seasons from their details. */
export async function getHeroSlides(trending: Movie[]): Promise<HeroSlide[]> {
  const picks = trending
    .filter((item) => item.backdrop_path && (item.media_type === "movie" || item.media_type === "tv"))
    .slice(0, HERO_SLIDES);

  const details = await Promise.allSettled(
    picks.map((item) => getShowById(item.media_type as MediaType, String(item.id))),
  );

  return picks.map((item, index) => {
    const mediaType = item.media_type as MediaType;
    const info = details[index].status === "fulfilled" ? details[index].value : null;
    const date = item.release_date || item.first_air_date;
    const seasons = info?.number_of_seasons;
    return {
      rank: index + 1,
      mediaType,
      id: item.id,
      title: item.title || item.name || "Untitled",
      year: date ? date.slice(0, 4) : null,
      overview: item.overview,
      backdropPath: item.backdrop_path,
      voteAverage: item.vote_count >= MIN_VOTES_FOR_SCORE && item.vote_average > 0 ? item.vote_average : null,
      genres: (info?.genres ?? []).slice(0, 3).map((genre) => GENRE_SHORT[genre.name] ?? genre.name),
      lengthLabel:
        mediaType === "movie"
          ? formatRuntime(info?.runtime)
          : seasons
            ? `${seasons} ${seasons === 1 ? "season" : "seasons"}`
            : null,
    };
  });
}

/**
 * Series worth knowing about right now: shows whose new season just started
 * plus brand-new series. TMDB's "airing" lists alone are dominated by
 * long-running weekly shows, so returning shows are only kept when their
 * current season premiered in the last few weeks.
 */
export async function getNoteworthyTv(excludeIds: Set<number>): Promise<Movie[]> {
  const [newSeries, airing] = await Promise.all([
    discoverTv({
      "first_air_date.gte": daysFromNow(-60),
      "first_air_date.lte": daysFromNow(0),
      "vote_count.gte": "10",
    }).catch(() => [] as Movie[]),
    discoverTv({
      "air_date.gte": daysFromNow(-21),
      "air_date.lte": daysFromNow(0),
      "vote_count.gte": "50",
    }).catch(() => [] as Movie[]),
  ]);

  const newSeriesIds = new Set(newSeries.map((show) => show.id));
  const candidates = airing.filter((show) => !newSeriesIds.has(show.id)).slice(0, 20);

  let returning: Movie[] = [];
  try {
    // Shared cache: most visits make no TMDB calls here at all.
    const { snapshots } = await loadTitleSnapshots(
      candidates.map((show) => ({ mediaType: "tv" as const, showId: String(show.id) })),
      { fetchBudget: 8 },
    );
    const today = isoDay(new Date());
    returning = candidates.filter((show) => {
      const snapshot = snapshots.get(snapshotKey("tv", String(show.id)));
      return (
        snapshot?.kind === "tv" &&
        // Season 28 of a procedural is routine, not noteworthy.
        (snapshot.lastEpisode?.season ?? 0) <= MAX_NOTEWORTHY_SEASON &&
        seasonJustStarted(snapshot.lastEpisode, snapshot.seasons, today)
      );
    });
  } catch (error) {
    logger.warn("noteworthy_tv_snapshots_failed", { error: String(error) });
  }

  const seen = new Set<number>();
  return [
    ...returning.map((show) => ({ ...show, badge: "New season" })),
    ...newSeries.map((show) => ({ ...show, badge: "New series" })),
  ]
    // Most popular first, so returns and new series mix naturally.
    .sort((a, b) => b.popularity - a.popularity)
    .filter((show) => {
      if (seen.has(show.id) || excludeIds.has(show.id) || !show.poster_path) return false;
      seen.add(show.id);
      return true;
    })
    .slice(0, 20);
}

/** New movies, minus anything already featured in the hero. */
export function labelNewMovies(movies: Movie[], excludeIds: Set<number>): Movie[] {
  return movies
    .filter((movie) => !excludeIds.has(movie.id) && movie.poster_path)
    .slice(0, 20)
    .map((movie) => ({ ...movie, badge: "New" }));
}
