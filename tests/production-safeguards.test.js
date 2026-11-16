const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const forum = require(path.join(root, ".tmp-test", "forum.js"));

assert.equal(forum.normalizeForumText(" hello  \r\nworld \t\n"), "hello\nworld");
assert.deepEqual(forum.decodeForumCursor("bad-value"), null);

const cursor = forum.encodeForumCursor(new Date("2026-08-13T00:00:00.000Z"), "post-id");
assert.equal(forum.decodeForumCursor(cursor).id, "post-id");

const tree = forum.buildForumReplyTree([
  { id: "child", parentId: "root", createdAt: "2026-08-13T00:01:00.000Z", replies: [] },
  { id: "root", parentId: null, createdAt: "2026-08-13T00:00:00.000Z", replies: [] },
]);
assert.equal(tree.length, 1);
assert.equal(tree[0].replies[0].id, "child");

const config = read("next.config.ts");
for (const header of ["Strict-Transport-Security", "X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy"]) {
  assert.ok(config.includes(header), `missing security header ${header}`);
}

const proxy = read("proxy.ts");
assert.ok(proxy.includes("contentSecurityPolicy"), "CSP must be configured");
assert.ok(proxy.includes("frame-ancestors"), "CSP must prevent framing");

const migration = read("prisma/migrations/20260813000000_production_safeguards/migration.sql");
assert.ok(migration.includes('CREATE TABLE IF NOT EXISTS "RateLimitBucket"'));
assert.ok(migration.includes('CREATE TABLE IF NOT EXISTS "ModerationReport"'));

// Regressions found in review
const layout = read("app/layout.tsx");
assert.ok(!/canonical/.test(layout), "root layout must not set a site-wide canonical URL");
assert.ok(!layout.includes("<main"), "pages own the <main> landmark; the layout must not add another");

const ci = read(".github/workflows/ci.yml");
assert.ok(!ci.includes("*** "), "CI workflow contains a stray patch marker");

const forumData = read("lib/forum-data.ts");
assert.ok(forumData.includes('comment.deletedAt ? "" : comment.text'), "deleted reply text must not be sent to clients");

console.log("Production safeguard tests passed.");
