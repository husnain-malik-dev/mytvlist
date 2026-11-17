import { getPrisma } from "@/app/db/prisma";
import { getClientIp } from "@/lib/request-ip";

export type RateLimitPolicy = {
  name: string;
  limit: number;
  windowSeconds: number;
};

export class RateLimitError extends Error {
  retryAfter: number;

  constructor(retryAfter: number) {
    super("Too many requests. Please wait and try again.");
    this.name = "RateLimitError";
    this.retryAfter = retryAfter;
  }
}

// Web Crypto works in both Node and Cloudflare Workers.
async function hashIdentifier(identifier: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(identifier));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

/**
 * Fixed-window limiter stored in Postgres so it is shared by every server
 * instance / Worker isolate (an in-memory Map is not on Workers).
 */
export async function consumeRateLimit(policy: RateLimitPolicy, identifier: string) {
  const now = new Date();
  const windowMs = policy.windowSeconds * 1000;
  const windowStart = Math.floor(now.getTime() / windowMs) * windowMs;
  const resetAt = new Date(windowStart + windowMs);
  const id = `${policy.name}:${await hashIdentifier(identifier)}:${windowStart}`;

  const bucket = await getPrisma().rateLimitBucket.upsert({
    where: { id },
    create: { id, count: 1, resetAt },
    update: { count: { increment: 1 } },
    select: { count: true, resetAt: true },
  });

  if (bucket.count > policy.limit) {
    throw new RateLimitError(Math.max(1, Math.ceil((bucket.resetAt.getTime() - now.getTime()) / 1000)));
  }

  // Cheap opportunistic cleanup keeps the table bounded without another service.
  if (Math.random() < 0.01) {
    void getPrisma().rateLimitBucket.deleteMany({ where: { resetAt: { lt: now } } }).catch(() => undefined);
  }

  return { remaining: Math.max(0, policy.limit - bucket.count), resetAt: bucket.resetAt };
}

export function getRequestIdentifier(request: Request) {
  return getClientIp(request.headers);
}

export const rateLimits = {
  search: { name: "search", limit: 30, windowSeconds: 60 },
  forumRead: { name: "forum-read", limit: 120, windowSeconds: 60 },
  post: { name: "forum-post", limit: 5, windowSeconds: 600 },
  reply: { name: "forum-reply", limit: 15, windowSeconds: 600 },
  vote: { name: "forum-vote", limit: 60, windowSeconds: 60 },
  report: { name: "forum-report", limit: 10, windowSeconds: 3600 },
  watchlist: { name: "watchlist", limit: 30, windowSeconds: 60 },
  review: { name: "review", limit: 10, windowSeconds: 3600 },
  upload: { name: "upload", limit: 10, windowSeconds: 3600 },
  moderation: { name: "moderation", limit: 120, windowSeconds: 60 },
} satisfies Record<string, RateLimitPolicy>;
