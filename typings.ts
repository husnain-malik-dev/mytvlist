export interface Movie {
  adult: boolean;
  backdrop_path: string;
  genre_ids: number[];
  id: number;
  original_language: string;
  original_title?: string; // Movie specific
  original_name?: string;  // TV show specific
  overview: string;
  popularity: number;
  poster_path: string;
  profile_path?: string;
  release_date?: string; // Movie specific
  first_air_date?: string; // TV show specific
  title?: string; // Movie specific
  name?: string; // TV show specific
  video?: boolean;
  vote_average: number;
  vote_count: number;
  media_type?: "movie" | "tv" | "person";
  /** Short label shown on the poster, e.g. "New season" (home rows). */
  badge?: string;
  character?: string;
  number_of_episodes?: number; // TV show specific
}

export type SearchResults = {
  page: number;
  results: Movie[];
  total_pages: number;
  total_results: number;
};

export type SearchSuggestion = {
  id: number;
  mediaType: "movie" | "tv";
  title: string;
  posterPath: string | null;
  voteAverage: number;
};

export type Genre = {
  id: number;
  name: string;
};

export type Genres = {
  genres: Genre[];
};

export interface Season {
  season_number: number;
  air_date?: string;
  episode_count?: number;
}

export interface EpisodeSummary {
  season_number: number;
  episode_number: number;
  name?: string;
  air_date?: string;
  episode_type?: string;
}

export interface Crew {
  job: string;
  name: string;
}

export interface Cast {
  id: number;
  name: string;
  title?: string;
  character: string;
  profile_path: string;
  backdrop_path?: string;
}

export interface ShowCredits {
  crew: Crew[];
  cast: Cast[];
}

export interface ShowDetails {
  id: number;
  title?: string;
  name?: string;
  tagline?: string;
  vote_average: number;
  vote_count: number;
  overview: string;
  backdrop_path: string;
  poster_path: string;
  status: string;
  runtime?: number;
  number_of_episodes?: number;
  number_of_seasons?: number;
  release_date?: string;
  first_air_date?: string;
  seasons?: Season[];
  last_episode_to_air?: EpisodeSummary | null;
  next_episode_to_air?: EpisodeSummary | null;
  genres: Genre[];
  created_by?: Crew[];
}
