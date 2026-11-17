import { SearchResults, ShowDetails, ShowCredits, Movie } from "@/typings";
import { getTmdbApiKey } from "@/lib/env";
import { logger } from "@/lib/logger";
import { MediaType } from "@/lib/routes";
import { rankByWeightedRating } from "@/lib/ratings";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";
/** TMDB refuses pages above 500. */
export const TMDB_MAX_PAGE = 500;

interface TMDBOptions {
  cacheTime?: number;
  params?: Record<string, string>;
}

export type ShowPageData = {
  details: ShowDetails;
  credits: ShowCredits;
  similar: SearchResults;
  recommendations: SearchResults;
};

/** Params that only make sense for list/discover/search endpoints. */
const LIST_DEFAULTS = { include_adult: "false", language: "en-US", page: "1" };

class TMDBClient {
  constructor(
    private readonly baseURL: string,
    private readonly apiKey: string,
  ) {}

  private async fetchFromTMDB(endpoint: string, options: TMDBOptions = {}): Promise<unknown> {
    const url = new URL(`${this.baseURL}${endpoint}`);
    url.searchParams.set("api_key", this.apiKey);
    for (const [key, value] of Object.entries(options.params ?? {})) {
      url.searchParams.set(key, value);
    }

    try {
      const response = await fetch(url.toString(), {
        method: "GET",
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(10_000),
        next: { revalidate: options.cacheTime ?? 60 * 60 * 24 * 7 },
      });

      if (!response.ok) {
        throw new Error(`TMDB API error: ${response.status} ${response.statusText}`);
      }

      const data: unknown = await response.json();
      if (!data || typeof data !== "object") {
        throw new Error("TMDB returned an invalid response");
      }
      return data;
    } catch (error) {
      logger.error("tmdb_request_failed", error, { endpoint });
      throw error;
    }
  }

  private list(endpoint: string, params: Record<string, string> = {}, cacheTime?: number) {
    return this.fetchFromTMDB(endpoint, { params: { ...LIST_DEFAULTS, ...params }, cacheTime });
  }

  async discoverMovies(genreId: string, page = 1): Promise<SearchResults> {
    if (!/^\d+$/.test(genreId)) throw new Error("Invalid genre ID");
    const data = await this.list("/discover/movie", {
      with_genres: genreId,
      sort_by: "popularity.desc",
      include_video: "false",
      page: String(clampPage(page)),
    }, 60 * 60 * 24);
    return toSearchResults(data);
  }

  async searchMulti(term: string, page = 1): Promise<SearchResults> {
    const data = await this.list(
      "/search/multi",
      { query: normalizeSearchTerm(term), page: String(clampPage(page)) },
      60 * 60 * 24,
    );
    return toSearchResults(data);
  }

  async getTrendingMovies(): Promise<Movie[]> {
    return getResults(await this.list("/trending/movie/week", {}, 60 * 60 * 24));
  }

  async getTopRatedMovies(): Promise<Movie[]> {
    return getResults(await this.list("/movie/top_rated"));
  }

  async getPopularMovies(): Promise<Movie[]> {
    return getResults(await this.list("/movie/popular", {}, 60 * 60 * 24));
  }

  /** Movies and series together, this week (people filtered out). */
  async getTrendingAll(): Promise<Movie[]> {
    const results = getResults(await this.list("/trending/all/week", {}, 60 * 60 * 24));
    return results.filter((item) => item.media_type === "movie" || item.media_type === "tv");
  }

  /** Popular movies released in the last `days` days (theatrical or digital). */
  async getNewMovies(days = 45): Promise<Movie[]> {
    const results = getResults(
      await this.list(
        "/discover/movie",
        {
          sort_by: "popularity.desc",
          "primary_release_date.gte": isoDaysFromNow(-days),
          "primary_release_date.lte": isoDaysFromNow(0),
          "vote_count.gte": "20",
          // 2 limited theatrical, 3 theatrical, 4 digital, 6 TV
          with_release_type: "2|3|4|6",
        },
        60 * 60 * 6,
      ),
    );
    return results.map((item) => ({ ...item, media_type: "movie" as const }));
  }

  /**
   * Movies whose release date is after today. Filters on the same date the
   * card shows (primary_release_date), unlike /movie/upcoming, which picks by
   * a US window but reports the earliest worldwide date.
   */
  async getUpcomingMovies(days = 120): Promise<Movie[]> {
    const results = getResults(
      await this.list(
        "/discover/movie",
        {
          sort_by: "popularity.desc",
          "primary_release_date.gte": isoDaysFromNow(1),
          "primary_release_date.lte": isoDaysFromNow(days),
        },
        60 * 60 * 12,
      ),
    );
    return results.map((item) => ({ ...item, media_type: "movie" as const }));
  }

  /** TV discovery with talk/news/reality/soap filtered out. */
  async discoverTv(params: Record<string, string>): Promise<Movie[]> {
    const results = getResults(
      await this.list(
        "/discover/tv",
        { sort_by: "popularity.desc", without_genres: "10763,10764,10766,10767", ...params },
        60 * 60 * 6,
      ),
    );
    return results.map((item) => ({ ...item, media_type: "tv" as const }));
  }

  async getTrendingTv(): Promise<Movie[]> {
    return getResults(await this.list("/trending/tv/week", {}, 60 * 60 * 24));
  }

  /**
   * "Highest rated", ranked by weighted rating (see lib/ratings.ts) instead of
   * TMDB's top_rated list, which lets titles with a few hundred fan votes
   * outrank proven classics. Candidates: the 60 best-scored titles with at
   * least 1,000 votes (3 pages). Changes slowly, so cached for a day.
   */
  async getHighestRated(mediaType: MediaType, limit = 20): Promise<Movie[]> {
    const pages = await Promise.allSettled(
      [1, 2, 3].map((page) =>
        this.list(
          `/discover/${mediaType}`,
          {
            sort_by: "vote_average.desc",
            "vote_count.gte": "1000",
            page: String(page),
            // TV: leave out news, reality, soap and talk shows.
            ...(mediaType === "tv" ? { without_genres: "10763,10764,10766,10767" } : {}),
          },
          60 * 60 * 24,
        ),
      ),
    );
    const candidates = pages.flatMap((page) => (page.status === "fulfilled" ? getResults(page.value) : []));
    if (candidates.length === 0) throw new Error("TMDB returned no highest-rated candidates");
    return rankByWeightedRating(candidates, limit).map((item) => ({ ...item, media_type: mediaType }));
  }

  async getTopRatedTv(): Promise<Movie[]> {
    return getResults(await this.list("/tv/top_rated"));
  }

  async getPopularTv(): Promise<Movie[]> {
    return getResults(await this.list("/tv/popular", {}, 60 * 60 * 24));
  }

  async getShowById(mediaType: MediaType, externalId: string): Promise<ShowDetails> {
    validateShowId(externalId);
    const data = await this.fetchFromTMDB(`/${mediaType}/${externalId}`, {
      params: { language: "en-US" },
      cacheTime: 60 * 60 * 24,
    });
    return data as ShowDetails;
  }

  async getShowPageData(mediaType: MediaType, externalId: string): Promise<ShowPageData> {
    validateShowId(externalId);
    const data = await this.fetchFromTMDB(`/${mediaType}/${externalId}`, {
      cacheTime: 60 * 60 * 24,
      params: {
        language: "en-US",
        append_to_response: "credits,similar,recommendations",
      },
    });

    if (!isRecord(data)) {
      throw new Error("TMDB returned invalid show data");
    }

    const details = data as unknown as ShowDetails & {
      credits?: ShowCredits;
      similar?: SearchResults;
      recommendations?: SearchResults;
    };

    return {
      details,
      credits: details.credits ?? { cast: [], crew: [] },
      similar: toSearchResults(details.similar ?? { results: [] }),
      recommendations: toSearchResults(details.recommendations ?? { results: [] }),
    };
  }

  /**
   * Raw details used by the shared title cache (lib/title-cache.ts): schedule
   * and season sizes, plus up to two seasons' episode lists, in one request.
   * Short HTTP cache because air dates change.
   */
  async getTitleSyncData(mediaType: MediaType, externalId: string, seasons: number[] = []): Promise<Record<string, unknown>> {
    validateShowId(externalId);
    const extras: string[] = [];
    if (mediaType === "tv") {
      for (const season of seasons.slice(0, 2)) {
        if (Number.isInteger(season) && season >= 0) extras.push(`season/${season}`);
      }
    }
    const data = await this.fetchFromTMDB(`/${mediaType}/${externalId}`, {
      params: { language: "en-US", ...(extras.length ? { append_to_response: extras.join(",") } : {}) },
      cacheTime: 60 * 60 * 3,
    });
    if (!isRecord(data)) throw new Error("TMDB returned invalid title data");
    return data;
  }

  async getSeason(externalId: string, season: number): Promise<Record<string, unknown>> {
    validateShowId(externalId);
    if (!Number.isInteger(season) || season < 0) throw new Error("Invalid season");
    const data = await this.fetchFromTMDB(`/tv/${externalId}/season/${season}`, {
      params: { language: "en-US" },
      cacheTime: 60 * 60 * 3,
    });
    if (!isRecord(data)) throw new Error("TMDB returned invalid season data");
    return data;
  }

  async getMovieGenres() {
    const data = await this.fetchFromTMDB("/genre/movie/list", {
      params: { language: "en-US" },
      cacheTime: 60 * 60 * 24 * 7,
    });

    if (!isRecord(data) || !Array.isArray(data.genres)) {
      throw new Error("TMDB returned invalid genre data");
    }

    return data.genres as { id: number; name: string }[];
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getResults(value: unknown): Movie[] {
  if (!isRecord(value) || !Array.isArray(value.results)) {
    throw new Error("TMDB returned invalid result data");
  }
  return value.results as Movie[];
}

function toSearchResults(value: unknown): SearchResults {
  const results = getResults(value);
  const record = value as Record<string, unknown>;
  return {
    page: typeof record.page === "number" ? record.page : 1,
    results,
    total_pages: typeof record.total_pages === "number" ? Math.min(record.total_pages, TMDB_MAX_PAGE) : 1,
    total_results: typeof record.total_results === "number" ? record.total_results : results.length,
  };
}

function isoDaysFromNow(days: number) {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

/** YYYY-MM-DD, `days` from today (negative = in the past). */
export const daysFromNow = isoDaysFromNow;

function clampPage(page: number) {
  return Math.min(TMDB_MAX_PAGE, Math.max(1, Math.floor(page) || 1));
}

function normalizeSearchTerm(term: string) {
  const normalizedTerm = term.trim();
  if (normalizedTerm.length < 2 || normalizedTerm.length > 50) {
    throw new Error("Search term must contain between 2 and 50 characters");
  }
  return normalizedTerm;
}

function validateShowId(externalId: string) {
  if (!/^\d+$/.test(externalId)) {
    throw new Error("Invalid show ID");
  }
}

let tmdbClient: TMDBClient | undefined;

function getTmdbClient() {
  return (tmdbClient ??= new TMDBClient(TMDB_BASE_URL, getTmdbApiKey()));
}

export const getDiscoverMovies = (genreId: string, page?: number) =>
  getTmdbClient().discoverMovies(genreId, page);
export const getSearchedMulti = (term: string, page?: number) =>
  getTmdbClient().searchMulti(term, page);
export const getTrendingMovies = () => getTmdbClient().getTrendingMovies();
export const getTopRatedMovies = () => getTmdbClient().getTopRatedMovies();
export const getPopularMovies = () => getTmdbClient().getPopularMovies();
export const getTrendingTv = () => getTmdbClient().getTrendingTv();
export const getTrendingAll = () => getTmdbClient().getTrendingAll();
export const getHighestRated = (mediaType: MediaType, limit?: number) => getTmdbClient().getHighestRated(mediaType, limit);
export const getNewMovies = (days?: number) => getTmdbClient().getNewMovies(days);
export const getUpcomingMovies = (days?: number) => getTmdbClient().getUpcomingMovies(days);
export const discoverTv = (params: Record<string, string>) => getTmdbClient().discoverTv(params);
export const getTopRatedTv = () => getTmdbClient().getTopRatedTv();
export const getPopularTv = () => getTmdbClient().getPopularTv();
export const getShowById = (mediaType: MediaType, externalId: string) =>
  getTmdbClient().getShowById(mediaType, externalId);
export const getShowPageData = (mediaType: MediaType, externalId: string) =>
  getTmdbClient().getShowPageData(mediaType, externalId);
export const getMovieGenres = () => getTmdbClient().getMovieGenres();
export const getTitleSyncData = (mediaType: MediaType, externalId: string, seasons?: number[]) =>
  getTmdbClient().getTitleSyncData(mediaType, externalId, seasons);
export const getSeason = (externalId: string, season: number) => getTmdbClient().getSeason(externalId, season);
