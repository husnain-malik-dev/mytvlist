export const WATCH_STATUSES = [
  "WATCHING",
  "PLAN_TO_WATCH",
  "COMPLETED",
  "ON_HOLD",
  "DROPPED",
] as const;

export type WatchStatus = (typeof WATCH_STATUSES)[number];

export const WATCH_STATUS_LABELS: Record<WatchStatus, string> = {
  WATCHING: "Watching",
  PLAN_TO_WATCH: "Plan to watch",
  COMPLETED: "Completed",
  ON_HOLD: "On hold",
  DROPPED: "Dropped",
};

export function isWatchStatus(value: unknown): value is WatchStatus {
  return typeof value === "string" && (WATCH_STATUSES as readonly string[]).includes(value);
}

export const WATCHLIST_SORTS = ["recent", "updated", "rating", "title"] as const;
export type WatchlistSort = (typeof WATCHLIST_SORTS)[number];

export const WATCHLIST_SORT_LABELS: Record<WatchlistSort, string> = {
  recent: "Recently added",
  updated: "Recently updated",
  rating: "Highest rated",
  title: "Title (A–Z)",
};

export function parseWatchlistSort(value: unknown): WatchlistSort {
  return typeof value === "string" && (WATCHLIST_SORTS as readonly string[]).includes(value)
    ? (value as WatchlistSort)
    : "recent";
}

/**
 * Keeps status and episode progress consistent:
 * - progress is clamped to [0, totalEpisodes]
 * - finishing every episode marks the show completed
 * - marking a show completed fills progress to the total
 */
export function normalizeProgress(input: {
  status: WatchStatus;
  episodesWatched: number | null;
  totalEpisodes: number | null;
}): { status: WatchStatus; episodesWatched: number | null } {
  let { status, episodesWatched } = input;
  const total = input.totalEpisodes && input.totalEpisodes > 0 ? input.totalEpisodes : null;

  if (episodesWatched !== null) {
    episodesWatched = Math.max(0, Math.floor(episodesWatched));
    if (total !== null) episodesWatched = Math.min(episodesWatched, total);
  }

  if (total !== null && episodesWatched === total && status !== "COMPLETED") {
    status = "COMPLETED";
  }

  if (status === "COMPLETED" && total !== null) {
    episodesWatched = total;
  }

  return { status, episodesWatched };
}
