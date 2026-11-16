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
