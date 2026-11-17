/**
 * Weighted ("Bayesian") rating, the formula IMDb uses for its Top 250:
 *
 *   weighted = v / (v + m) * R  +  m / (v + m) * C
 *
 * R = the title's average score, v = its number of votes,
 * m = votes needed before the title's own score dominates,
 * C = the typical score across titles.
 *
 * A title with few votes is pulled toward C; one with many keeps almost all
 * of its own score. So 9.6 from 424 fans no longer beats 9.0 from 19,000.
 * No imports, so it can be unit-tested.
 */

/** Votes at which a title's own score counts as much as the typical score. */
export const WEIGHT_MIN_VOTES = 2000;
/** Typical TMDB score among titles with a meaningful number of votes. */
export const WEIGHT_MEAN_SCORE = 7.0;

export function weightedRating(
  score: number,
  votes: number,
  minVotes = WEIGHT_MIN_VOTES,
  meanScore = WEIGHT_MEAN_SCORE,
): number {
  if (!Number.isFinite(score) || !Number.isFinite(votes) || votes <= 0) return meanScore;
  return (votes / (votes + minVotes)) * score + (minVotes / (votes + minVotes)) * meanScore;
}

/** Highest weighted rating first; ties go to the title with more votes. Drops duplicate ids. */
export function rankByWeightedRating<T extends { id: number; vote_average: number; vote_count: number }>(
  items: T[],
  limit = 20,
): T[] {
  const seen = new Set<number>();
  return items
    .filter((item) => (seen.has(item.id) ? false : (seen.add(item.id), true)))
    .map((item) => ({ item, weighted: weightedRating(item.vote_average, item.vote_count) }))
    .sort((a, b) => b.weighted - a.weighted || b.item.vote_count - a.item.vote_count)
    .slice(0, limit)
    .map(({ item }) => item);
}
