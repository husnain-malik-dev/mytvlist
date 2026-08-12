const assert = require("node:assert/strict");
const { getTitlePath } = require("../.tmp-test/routes.js");
const getImagePath = require("../.tmp-test/getImagePath.js").default;

assert.equal(
  getTitlePath("movie", "Spider-Man: Homecoming", 603),
  "/title/movie/Spider-Man%3A%20Homecoming/603",
);

assert.match(getImagePath("poster.jpg"), /^https:\/\/image\.tmdb\.org\//);
console.log("Route and image helper tests passed.");
