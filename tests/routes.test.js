const assert = require("node:assert/strict");
const { getTitlePath, slugifyTitle } = require("../.tmp-test/routes.js");
const getImagePath = require("../.tmp-test/getImagePath.js").default;

assert.equal(getTitlePath("movie", "Spider-Man: Homecoming", 315635), "/title/movie/spider-man-homecoming/315635");
assert.equal(getTitlePath("tv", "Law & Order", 549), "/title/tv/law-and-order/549");
assert.equal(slugifyTitle("Amélie"), "amelie");
assert.equal(slugifyTitle("  !!! "), "untitled");
assert.equal(slugifyTitle(undefined), "untitled");
// Non-Latin titles keep their letters instead of collapsing to "untitled".
assert.equal(slugifyTitle("千と千尋の神隠し"), "千と千尋の神隠し");
assert.ok(slugifyTitle("a".repeat(200)).length <= 80);
assert.ok(!slugifyTitle(`${"word ".repeat(30)}`).endsWith("-"));

assert.match(getImagePath("poster.jpg"), /^https:\/\/image\.tmdb\.org\//);
assert.equal(getImagePath("/abc.jpg", false, "w185"), "https://image.tmdb.org/t/p/w185/abc.jpg");
console.log("Route and image helper tests passed.");
