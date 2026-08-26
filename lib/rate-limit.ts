import { createHash } from "crypto";
import { getPrisma } from "@/app/db/prisma";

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

function bucketId(policy: RateLimitPolicy, identifier: string, now: Date) {
  const windowMs = policy.windowSeconds * 1000;
  const windowStart = Math.floor(now.getTime() / windowMs) * windowMs;
  const identityHash = createHash("sha256").update(identifier).digest("hex").slice(0, 32);
  return `${policy.name}:${identityHash}:${windowStart}`;
}

export async function consumeRateLimit(policy: RateLimitPolicy, identifier: string) {
  const now = new Date();
  const resetAt = new Date(Math.floor(now.getTime() / (policy.windowSeconds * 1000)) * policy.windowSeconds * 1000 + policy.windowSeconds * 1000);
  const id = bucketId(policy, identifier, now);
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
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

export const rateLimits = {
  search: { name: "search", limit: 30, windowSeconds: 60 },
  forumRead: { name: "forum-read", limit: 120, windowSeconds: 60 },
  post: { name: "forum-post", limit: 5, windowSeconds: 600 },
  reply: { name: "forum-reply", limit: 15, windowSeconds: 600 },
  vote: { name: "forum-vote", limit: 60, windowSeconds: 60 },
  report: { name: "forum-report", limit: 10, windowSeconds: 3600 },
  watchlist: { name: "watchlist", limit: 30, windowSeconds: 60 },
  upload: { name: "upload", limit: 10, windowSeconds: 3600 },
} satisfies Record<string, RateLimitPolicy>;
