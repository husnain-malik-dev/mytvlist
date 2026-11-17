const assert = require("node:assert/strict");
const { normalizeProgress, isWatchStatus, parseWatchlistSort } = require("../.tmp-test/watchlist.js");
const { getVoteTransition } = require("../.tmp-test/forum.js");
const { isAllowedImageUrl } = require("../.tmp-test/image-hosts.js");
const { getClientIp } = require("../.tmp-test/request-ip.js");

// --- watch progress ---
assert.deepEqual(
  normalizeProgress({ status: "WATCHING", episodesWatched: 10, totalEpisodes: 10 }),
  { status: "COMPLETED", episodesWatched: 10 },
  "finishing every episode completes the show",
);
assert.deepEqual(
  normalizeProgress({ status: "WATCHING", episodesWatched: 99, totalEpisodes: 10 }),
  { status: "COMPLETED", episodesWatched: 10 },
  "progress is clamped to the episode count",
);
assert.deepEqual(
  normalizeProgress({ status: "COMPLETED", episodesWatched: 3, totalEpisodes: 8 }),
  { status: "COMPLETED", episodesWatched: 8 },
  "completing fills progress",
);
assert.deepEqual(
  normalizeProgress({ status: "WATCHING", episodesWatched: -4, totalEpisodes: null }),
  { status: "WATCHING", episodesWatched: 0 },
);
assert.deepEqual(
  normalizeProgress({ status: "PLAN_TO_WATCH", episodesWatched: null, totalEpisodes: 12 }),
  { status: "PLAN_TO_WATCH", episodesWatched: null },
);
assert.equal(isWatchStatus("ON_HOLD"), true);
assert.equal(isWatchStatus("WATCHED"), false);
assert.equal(parseWatchlistSort("rating"), "rating");
assert.equal(parseWatchlistSort("drop table"), "recent");

// --- vote toggling ---
assert.deepEqual(getVoteTransition(undefined, 1), { next: 1, delta: 1 });
assert.deepEqual(getVoteTransition(1, 1), { next: 0, delta: -1 }, "same vote again clears it");
assert.deepEqual(getVoteTransition(1, -1), { next: -1, delta: -2 }, "switching sides moves by 2");
assert.deepEqual(getVoteTransition(-1, -1), { next: 0, delta: 1 });

// --- image hosts ---
assert.equal(isAllowedImageUrl("https://utfs.io/f/abc.jpg"), true);
assert.equal(isAllowedImageUrl("https://x1y2z3.ufs.sh/f/abc.jpg"), true, "UploadThing v7 ufsUrl");
assert.equal(isAllowedImageUrl("https://image.tmdb.org/t/p/w500/a.jpg"), true);
assert.equal(isAllowedImageUrl("http://utfs.io/f/abc.jpg"), false, "https only");
assert.equal(isAllowedImageUrl("https://evil.com/f/abc.jpg"), false);
assert.equal(isAllowedImageUrl("https://ufs.sh.evil.com/f/a.jpg"), false);
assert.equal(isAllowedImageUrl("https://a.b.ufs.sh/f/a.jpg"), false);
assert.equal(isAllowedImageUrl("https://user:pass@utfs.io/f/a.jpg"), false);
assert.equal(isAllowedImageUrl("not a url"), false);

// --- client IP for rate limiting ---
const headers = (values) => ({ get: (name) => values[name] ?? null });
assert.equal(
  getClientIp(headers({ "cf-connecting-ip": "1.1.1.1", "x-forwarded-for": "6.6.6.6, 1.1.1.1" })),
  "1.1.1.1",
  "Cloudflare's header wins over the spoofable x-forwarded-for",
);
assert.equal(getClientIp(headers({ "x-forwarded-for": "2.2.2.2, 3.3.3.3" })), "2.2.2.2");
assert.equal(getClientIp(headers({})), "unknown");

console.log("Watchlist, vote, image host and IP tests passed.");

// --- episode math (Up Next) ---
{
  const { locateEpisode, episodeIndex, getUpNextState, countAiredEpisodes, episodeBadge } = require("../.tmp-test/episodes.js");
  const seasons = [
    { season: 0, episodeCount: 3, airDate: null }, // specials are ignored
    { season: 1, episodeCount: 10, airDate: "2020-01-01" },
    { season: 2, episodeCount: 8, airDate: "2022-01-01" },
    { season: 3, episodeCount: 0, airDate: null }, // announced, no episodes yet
  ];
  assert.deepEqual(locateEpisode(seasons, 1), { season: 1, episode: 1 });
  assert.deepEqual(locateEpisode(seasons, 10), { season: 1, episode: 10 });
  assert.deepEqual(locateEpisode(seasons, 11), { season: 2, episode: 1 }, "rolls into the next season");
  assert.equal(locateEpisode(seasons, 19), null, "past the last known episode");
  assert.equal(locateEpisode(seasons, 0), null);
  assert.equal(episodeIndex(seasons, { season: 2, episode: 3 }), 13);
  assert.equal(episodeIndex(seasons, { season: 2, episode: 9 }), null);

  const ep = (season, episode, airDate, type = "standard") => ({ season, episode, airDate, name: null, runtime: null, stillPath: null, type });
  const airing = {
    seasons,
    lastEpisode: ep(2, 4, "2026-11-10"),
    nextEpisode: ep(2, 5, "2026-11-20"),
    status: "Returning Series",
  };
  const today = "2026-11-17";
  assert.equal(countAiredEpisodes(airing, today), 14);
  assert.deepEqual(getUpNextState(airing, 12, today), {
    kind: "next",
    position: { season: 2, episode: 3 },
    airedCount: 14,
    remaining: 2,
    isSeasonStart: false,
  });
  assert.equal(getUpNextState(airing, 10, today).isSeasonStart, true, "S2 E1 starts a season");
  assert.deepEqual(getUpNextState(airing, 14, today), { kind: "caught-up", upcoming: airing.nextEpisode });
  assert.equal(getUpNextState(airing, null, today).position.episode, 1, "no progress = first episode");
  assert.equal(
    countAiredEpisodes({ ...airing, lastEpisode: ep(2, 5, "2026-11-20") }, today),
    14,
    "a 'last' episode dated in the future is not counted as aired",
  );

  const ended = { seasons, lastEpisode: ep(2, 8, "2022-03-01"), nextEpisode: null, status: "Ended" };
  assert.deepEqual(getUpNextState(ended, 18, today), { kind: "finished" });
  assert.deepEqual(getUpNextState({ ...ended, status: "Returning Series" }, 18, today), { kind: "caught-up", upcoming: null });
  assert.deepEqual(getUpNextState({ seasons: [], lastEpisode: null, nextEpisode: null, status: null }, 0, today), { kind: "unknown" });

  assert.equal(episodeBadge(ep(1, 1, null)), "Series premiere");
  assert.equal(episodeBadge(ep(3, 1, null)), "Season premiere");
  assert.equal(episodeBadge(ep(3, 8, null, "finale")), "Finale");
  assert.equal(episodeBadge(ep(3, 4, null)), null);
}

console.log("up-next logic tests passed");


// --- reviews ---
{
  const { parseReviewSort, summarizeRatings, progressBadge, normalizeReviewBody } = require("../.tmp-test/reviews.js");
  assert.equal(parseReviewSort("newest"), "newest");
  assert.equal(parseReviewSort("1; drop"), "top", "unknown sorts fall back to most liked");
  assert.equal(normalizeReviewBody("  Great show.\r\n\r\n\r\n\r\nLoved it.  \n"), "Great show.\n\nLoved it.");

  const summary = summarizeRatings([{ rating: 10, count: 2 }, { rating: 7, count: 1 }, { rating: null, count: 5 }, { rating: 11, count: 1 }]);
  assert.equal(summary.count, 3, "unrated and out-of-range rows are ignored");
  assert.equal(summary.average, 9);
  assert.equal(summary.counts[9], 2);
  assert.equal(summary.counts[6], 1);
  assert.deepEqual(summarizeRatings([]), { count: 0, average: null, counts: Array(10).fill(0) });

  assert.equal(progressBadge({ mediaType: "tv", status: "WATCHING", episodesWatched: 8, totalEpisodes: 24 }), "Watching · 8/24 eps");
  assert.equal(progressBadge({ mediaType: "tv", status: "COMPLETED", episodesWatched: 24, totalEpisodes: 24 }), "Completed");
  assert.equal(progressBadge({ mediaType: "movie", status: "COMPLETED", episodesWatched: null, totalEpisodes: null }), "Watched");
  assert.equal(progressBadge({ mediaType: "tv", status: "DROPPED", episodesWatched: 0, totalEpisodes: 10 }), "Dropped");
  assert.equal(progressBadge(null), null);
  console.log("review logic tests passed");
}

// --- home page: TMDB image sizes and "new season" detection ---
{
  const { pickTmdbSize, tmdbBackdropLoader, BACKDROP_SIZES } = require("../.tmp-test/tmdb-image-loader.js");
  assert.equal(pickTmdbSize(640, BACKDROP_SIZES), "w780");
  assert.equal(pickTmdbSize(1280, BACKDROP_SIZES), "w1280");
  assert.equal(pickTmdbSize(1920, BACKDROP_SIZES), "original", "full-HD hero gets the original, not a stretched w1280");
  assert.equal(tmdbBackdropLoader({ src: "/abc.jpg", width: 3840 }), "https://image.tmdb.org/t/p/original/abc.jpg");
  assert.equal(tmdbBackdropLoader({ src: "https://image.tmdb.org/t/p/w500/abc.jpg", width: 300 }), "https://image.tmdb.org/t/p/w300/abc.jpg");

  const { seasonJustStarted } = require("../.tmp-test/episodes.js");
  const ep = (season, episode, airDate) => ({ season, episode, airDate, name: null, runtime: null, stillPath: null, type: null });
  const seasons = [
    { season: 1, episodeCount: 8, airDate: "2022-09-01" },
    { season: 3, episodeCount: 8, airDate: "2026-10-21" },
  ];
  assert.equal(seasonJustStarted(ep(3, 4, "2026-11-11"), seasons, "2026-11-17"), true, "S3 premiered 4 weeks ago = new season");
  assert.equal(seasonJustStarted(ep(3, 4, "2026-11-11"), seasons, "2027-01-30"), false, "premiered too long ago");
  assert.equal(seasonJustStarted(ep(1, 6, "2022-10-01"), seasons, "2022-10-02"), false, "season 1 is a new series, not a return");
  assert.equal(seasonJustStarted(ep(2, 1, "2026-11-11"), seasons, "2026-11-17"), false, "unknown premiere date");
  assert.equal(seasonJustStarted(null, seasons, "2026-11-17"), false);
  console.log("home feed tests passed");
}

// --- weighted rating (Highest rated row) ---
{
  const { weightedRating, rankByWeightedRating } = require("../.tmp-test/ratings.js");
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.01, `${actual} ≈ ${expected}`);
  near(weightedRating(9.0, 19136), 8.81);
  near(weightedRating(9.6, 424), 7.45);
  near(weightedRating(8.0, 0), 7.0);
  const ranked = rankByWeightedRating([
    { id: 1, vote_average: 9.6, vote_count: 424 },   // fan-voted newcomer
    { id: 2, vote_average: 9.0, vote_count: 19136 }, // Breaking Bad
    { id: 3, vote_average: 8.7, vote_count: 31864 }, // Shawshank
    { id: 2, vote_average: 9.0, vote_count: 19136 }, // duplicate from another page
  ], 10);
  assert.deepEqual(ranked.map((item) => item.id), [2, 3, 1], "votes temper scores; duplicates dropped");
  console.log("weighted rating tests passed");
}

// --- coming soon dates ---
{
  const { formatShortDate, isUpcoming } = require("../.tmp-test/episodes.js");
  assert.equal(formatShortDate("2026-12-16", "2026-11-17"), "Dec 16");
  assert.equal(formatShortDate("2027-03-03", "2026-11-17"), "Mar 3, 2027", "next year shows the year");
  assert.equal(isUpcoming("2026-11-18", "2026-11-17", 120), true);
  assert.equal(isUpcoming("2026-11-17", "2026-11-17", 120), false, "releasing today is no longer 'coming soon'");
  assert.equal(isUpcoming("2026-10-07", "2026-11-17", 120), false, "already released");
  assert.equal(isUpcoming("2027-06-01", "2026-11-17", 120), false, "too far out");
  assert.equal(isUpcoming(null, "2026-11-17", 120), false);
  console.log("coming soon tests passed");
}
