import { SearchResults, ShowDetails, ShowCredits, Movie } from "@/typings";
import { getTmdbApiKey } from "@/lib/env";
import { MediaType } from "@/lib/routes";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";

interface TMDBOptions {
  cacheTime?: number;
  additionalParams?: Record<string, string>;
}

export type ShowPageData = {
  details: ShowDetails;
  credits: ShowCredits;
  similar: SearchResults;
  recommendations: SearchResults;
};

class TMDBClient {
  private baseURL: string;
  private apiKey: string;

  constructor(baseURL: string, apiKey: string) {
    this.baseURL = baseURL;
    this.apiKey = apiKey;
  }

  private async fetchFromTMDB(
    endpoint: string,
    options: TMDBOptions = {},
  ): Promise<unknown> {
    const url = new URL(`${this.baseURL}${endpoint}`);

    // Set API key as query parameter (TMDB v3 standard)
    url.searchParams.set("api_key", this.apiKey);

    // Set default params
    url.searchParams.set("include_adult", "false");
    url.searchParams.set("include_video", "false");
    url.searchParams.set("sort_by", "popularity.desc");
    url.searchParams.set("language", "en-US");
    url.searchParams.set("page", "1");

    // Set additional params
    if (options.additionalParams) {
      Object.entries(options.additionalParams).forEach(([key, value]) => {
        url.searchParams.set(key, value);
      });
    }

    const fetchOptions: RequestInit = {
      method: "GET",
      headers: {
        accept: "application/json",
      },
      signal: AbortSignal.timeout(10_000),
      next: {
        revalidate: options.cacheTime ?? 60 * 60 * 24 * 7, // 7 days default
      },
    };

    try {
      const response = await fetch(url.toString(), fetchOptions);

      if (!response.ok) {
        throw new Error(`TMDB API error: ${response.status} ${response.statusText}`);
      }

      const data: unknown = await response.json();

      if (!data || typeof data !== "object") {
        throw new Error("TMDB returned an invalid response");
      }

      return data;
    } catch (error) {
      console.error("Error fetching from TMDB:", error);
      throw error;
    }
  }

  async getDiscoverMovies(genreId?: string, keywords?: string): Promise<Movie[]> {
    const params: Record<string, string> = {};
    if (keywords?.trim()) params.with_keywords = keywords.trim();
    if (genreId) {
      if (!/^\d+$/.test(genreId)) throw new Error("Invalid genre ID");
      params.with_genres = genreId;
    }

    const data = await this.fetchFromTMDB("/discover/movie", { additionalParams: params });
    return getResults(data);
  }

  async searchMovies(term: string): Promise<Movie[]> {
    const normalizedTerm = normalizeSearchTerm(term);
    const data = await this.fetchFromTMDB("/search/movie", {
      additionalParams: { query: normalizedTerm },
      cacheTime: 60 * 60 * 24, // 1 day for search
    });
    return getResults(data);
  }

  async searchMulti(term: string): Promise<Movie[]> {
    const normalizedTerm = normalizeSearchTerm(term);
    const data = await this.fetchFromTMDB("/search/multi", {
      additionalParams: { query: normalizedTerm },
      cacheTime: 60 * 60 * 24,
    });
    return getResults(data);
  }

  async getUpcomingMovies(): Promise<Movie[]> {
    const data = await this.fetchFromTMDB("/movie/upcoming");
    return getResults(data);
  }

  async getTrendingMovies(): Promise<Movie[]> {
    const data = await this.fetchFromTMDB("/trending/movie/week");
    return getResults(data);
  }

  async getTopRatedMovies(): Promise<Movie[]> {
    const data = await this.fetchFromTMDB("/movie/top_rated");
    return getResults(data);
  }

  async getPopularMovies(): Promise<Movie[]> {
    const data = await this.fetchFromTMDB("/movie/popular");
    return getResults(data);
  }

  async getTrendingTv(): Promise<Movie[]> {
    const data = await this.fetchFromTMDB("/trending/tv/week");
    return getResults(data);
  }

  async getTopRatedTv(): Promise<Movie[]> {
    const data = await this.fetchFromTMDB("/tv/top_rated", {
      additionalParams: { language: "en-US", page: "1" },
    });
    return getResults(data);
  }

  async getPopularTv(): Promise<Movie[]> {
    const data = await this.fetchFromTMDB("/tv/popular", {
      additionalParams: { language: "en-US", page: "1" },
    });
    return getResults(data);
  }

  async getShowById(mediaType: MediaType, externalId: string): Promise<ShowDetails> {
    validateShowId(externalId);
    const data = await this.fetchFromTMDB(`/${mediaType}/${externalId}`);
    return data as ShowDetails;
  }

  async getShowPageData(mediaType: MediaType, externalId: string): Promise<ShowPageData> {
    validateShowId(externalId);
    const data = await this.fetchFromTMDB(`/${mediaType}/${externalId}`, {
      cacheTime: 60 * 60 * 24,
      additionalParams: {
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

  async getShowCredits(mediaType: MediaType, externalId: string): Promise<ShowCredits> {
    validateShowId(externalId);
    const data = await this.fetchFromTMDB(`/${mediaType}/${externalId}/credits`);
    return data as ShowCredits;
  }

  async getSimilarShows(mediaType: MediaType, externalId: string): Promise<SearchResults> {
    validateShowId(externalId);
    const data = await this.fetchFromTMDB(`/${mediaType}/${externalId}/similar`);
    return toSearchResults(data);
  }

  async getRecommendations(mediaType: MediaType, externalId: string): Promise<SearchResults> {
    validateShowId(externalId);
    const data = await this.fetchFromTMDB(`/${mediaType}/${externalId}/recommendations`);
    return toSearchResults(data);
  }

  async getMovieGenres() {
    const data = await this.fetchFromTMDB("/genre/movie/list", {
      cacheTime: 60 * 60 * 24,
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
  if (!isRecord(value) || !Array.isArray(value.results)) {
    throw new Error("TMDB returned invalid recommendation data");
  }

  return {
    page: typeof value.page === "number" ? value.page : 1,
    results: value.results as Movie[],
    total_pages: typeof value.total_pages === "number" ? value.total_pages : 1,
    total_results:
      typeof value.total_results === "number" ? value.total_results : value.results.length,
  };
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

// Export functions for backward compatibility
export const getDiscoverMovies = (genreId?: string, keywords?: string) =>
  getTmdbClient().getDiscoverMovies(genreId, keywords);
export const getSearchedMovies = (term: string) => getTmdbClient().searchMovies(term);
export const getSearchedMulti = (term: string) => getTmdbClient().searchMulti(term);
export const getUpcomingMovies = () => getTmdbClient().getUpcomingMovies();
export const getTrendingMovies = () => getTmdbClient().getTrendingMovies();
export const getTopRatedMovies = () => getTmdbClient().getTopRatedMovies();
export const getPopularMovies = () => getTmdbClient().getPopularMovies();
export const getTrendingTv = () => getTmdbClient().getTrendingTv();
export const getTopRatedTv = () => getTmdbClient().getTopRatedTv();
export const getPopularTv = () => getTmdbClient().getPopularTv();
export const getShowById = (mediaType: MediaType, externalId: string) =>
  getTmdbClient().getShowById(mediaType, externalId);
export const getShowPageData = (mediaType: MediaType, externalId: string) =>
  getTmdbClient().getShowPageData(mediaType, externalId);
export const getShowCredits = (mediaType: MediaType, externalId: string) =>
  getTmdbClient().getShowCredits(mediaType, externalId);
export const getSimilarShows = (mediaType: MediaType, externalId: string) =>
  getTmdbClient().getSimilarShows(mediaType, externalId);
export const getRecommendations = (mediaType: MediaType, externalId: string) =>
  getTmdbClient().getRecommendations(mediaType, externalId);
export const getMovieGenres = () => getTmdbClient().getMovieGenres();
