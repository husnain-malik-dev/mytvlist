import { loadEnvConfig } from "@next/env";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma-node/client.js";

loadEnvConfig(process.cwd());

function extractText(value) {
  if (!value) return "";

  try {
    return normalize(readNode(JSON.parse(value)));
  } catch {
    return normalize(value);
  }
}

function readNode(value) {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  if (Array.isArray(value)) return value.map(readNode).filter(Boolean).join("\n");
  if (typeof value.text === "string") return value.text;
  return Array.isArray(value.content)
    ? value.content.map(readNode).filter(Boolean).join("\n")
    : "";
}

function normalize(value) {
  return value.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required");

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    const [posts, comments] = await Promise.all([
      prisma.post.findMany({
        select: { id: true, textContent: true, bodyText: true, createdAt: true, updatedAt: true },
      }),
      prisma.comment.findMany({
        select: { postId: true, createdAt: true },
        where: { postId: { not: null } },
      }),
    ]);

    const latestCommentByPost = new Map();
    for (const comment of comments) {
      if (!comment.postId) continue;
      const current = latestCommentByPost.get(comment.postId);
      if (!current || comment.createdAt > current) latestCommentByPost.set(comment.postId, comment.createdAt);
    }

    let updated = 0;
    for (const post of posts) {
      const latestComment = latestCommentByPost.get(post.id);
      const activity = [post.createdAt, post.updatedAt, latestComment].filter(Boolean).sort((a, b) => b - a)[0];
      const bodyText = post.bodyText ?? (post.textContent ? extractText(post.textContent) : null);

      await prisma.post.update({
        where: { id: post.id },
        data: { bodyText, lastActivityAt: activity || post.createdAt },
      });
      updated += 1;
    }

    console.log(`Forum backfill complete: ${updated} posts processed.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Forum backfill failed:", error);
  process.exitCode = 1;
});
