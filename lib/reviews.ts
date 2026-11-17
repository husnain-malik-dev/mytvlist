/**
 * Review rules and display helpers. Pure functions with no imports so they
 * can be unit-tested (see tests/logic.test.js).
 */

export const REVIEW_MIN_LENGTH = 20;
export const REVIEW_MAX_LENGTH = 5000;
/** Reviews shown on the title page before "See all". */
export const REVIEW_PREVIEW_COUNT = 2;
export const REVIEWS_PAGE_SIZE = 20;

export const REVIEW_SORTS = ["top", "newest", "highest", "lowest"] as const;
export type ReviewSort = (typeof REVIEW_SORTS)[number];

export const REVIEW_SORT_LABELS: Record<ReviewSort, string> = {
  top: "Most liked",
  newest: "Newest",
  highest: "Highest rated",
  lowest: "Lowest rated",
};

export function parseReviewSort(value: unknown): ReviewSort {
  return typeof value === "string" && (REVIEW_SORTS as readonly string[]).includes(value)
    ? (value as ReviewSort)
    : "top";
}

/** Collapses runs of blank lines and trims, so length checks match what's shown. */
export function normalizeReviewBody(value: string) {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export type RatingSummary = {
  count: number;
  average: number | null;
  /** counts[0] = how many rated 1 … counts[9] = rated 10 */
  counts: number[];
};

export function summarizeRatings(rows: { rating: number | null; count: number }[]): RatingSummary {
  const counts = Array.from({ length: 10 }, () => 0);
  let total = 0;
  let sum = 0;
  for (const row of rows) {
    if (row.rating === null || !Number.isInteger(row.rating) || row.rating < 1 || row.rating > 10) continue;
    counts[row.rating - 1] += row.count;
    total += row.count;
    sum += row.rating * row.count;
  }
  return { count: total, average: total > 0 ? Math.round((sum / total) * 10) / 10 : null, counts };
}

/** "Completed", "Watching · 8/24 eps", ... from the reviewer's list entry. */
export function progressBadge(entry: {
  mediaType: string;
  status: string | null;
  episodesWatched: number | null;
  totalEpisodes: number | null;
} | null): string | null {
  if (!entry?.status) return null;
  const labels: Record<string, string> = {
    WATCHING: "Watching",
    PLAN_TO_WATCH: "Plan to watch",
    COMPLETED: entry.mediaType === "movie" ? "Watched" : "Completed",
    ON_HOLD: "On hold",
    DROPPED: "Dropped",
  };
  const label = labels[entry.status];
  if (!label) return null;
  const hasProgress =
    entry.mediaType === "tv" &&
    entry.status !== "COMPLETED" &&
    entry.status !== "PLAN_TO_WATCH" &&
    entry.episodesWatched !== null &&
    entry.episodesWatched > 0;
  if (!hasProgress) return label;
  return `${label} · ${entry.episodesWatched}${entry.totalEpisodes ? `/${entry.totalEpisodes}` : ""} eps`;
}
