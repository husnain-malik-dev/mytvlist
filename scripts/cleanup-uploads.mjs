/**
 * Deletes UploadThing files that no forum post references (e.g. an image was
 * uploaded in the composer but the post was never published, or the image was
 * removed/replaced while editing).
 *
 * Dry run by default; pass --delete to actually delete.
 *   npm run uploads:cleanup             # list orphans
 *   npm run uploads:cleanup -- --delete # delete them
 *
 * Files younger than --min-age-hours (default 24) are skipped so uploads for
 * posts that are still being written are never removed.
 */
import { loadEnvConfig } from "@next/env";
import { PrismaPg } from "@prisma/adapter-pg";
import { UTApi } from "uploadthing/server";
import { PrismaClient } from "../generated/prisma-node/client.js";

loadEnvConfig(process.cwd());

const args = process.argv.slice(2);
const shouldDelete = args.includes("--delete");
const ageFlag = args.find((arg) => arg.startsWith("--min-age-hours="));
const minAgeHours = ageFlag ? Number(ageFlag.split("=")[1]) : 24;
if (!Number.isFinite(minAgeHours) || minAgeHours < 1) {
  throw new Error("--min-age-hours must be a number >= 1");
}

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
if (!process.env.UPLOADTHING_TOKEN) throw new Error("UPLOADTHING_TOKEN is required");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const utapi = new UTApi();

/** File key from https://utfs.io/f/<key> or https://<app>.ufs.sh/f/<key>. */
function keyFromUrl(value) {
  try {
    const url = new URL(value);
    const match = url.pathname.match(/^\/f\/([^/]+)$/);
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

try {
  const posts = await prisma.post.findMany({
    where: { imageString: { not: null } },
    select: { imageString: true },
  });
  const referenced = new Set(posts.map((post) => keyFromUrl(post.imageString)).filter(Boolean));

  const cutoff = Date.now() - minAgeHours * 60 * 60 * 1000;
  const orphans = [];
  for (let offset = 0; ; offset += 500) {
    const { files, hasMore } = await utapi.listFiles({ limit: 500, offset });
    for (const file of files) {
      if (file.status === "Uploaded" && file.uploadedAt < cutoff && !referenced.has(file.key)) {
        orphans.push(file);
      }
    }
    if (!hasMore) break;
  }

  console.log(`${referenced.size} referenced image(s); ${orphans.length} orphaned file(s) older than ${minAgeHours}h.`);
  for (const file of orphans) {
    console.log(`  ${file.key}  ${file.name}  ${new Date(file.uploadedAt).toISOString()}`);
  }

  if (!shouldDelete) {
    if (orphans.length) console.log("Dry run only. Re-run with --delete to remove these files.");
  } else if (orphans.length) {
    for (let i = 0; i < orphans.length; i += 100) {
      await utapi.deleteFiles(orphans.slice(i, i + 100).map((file) => file.key));
    }
    console.log(`Deleted ${orphans.length} file(s).`);
  }
} finally {
  await prisma.$disconnect();
}
