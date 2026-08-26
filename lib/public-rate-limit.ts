export type PublicRateLimitPolicy = {
  name: string;
  limit: number;
  windowSeconds: number;
};

export class PublicRateLimitError extends Error {
  retryAfter: number;

  constructor(retryAfter: number) {
    super("Too many requests. Please wait and try again.");
    this.name = "PublicRateLimitError";
    this.retryAfter = retryAfter;
  }
}

type RateLimitBucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, RateLimitBucket>();
const MAX_BUCKETS = 10_000;

export function getPublicRequestIdentifier(request: Request) {
  const cloudflareIp = request.headers.get("cf-connecting-ip")?.trim();
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();

  return cloudflareIp || forwarded || realIp || "unknown";
}

export function consumePublicRateLimit(
  policy: PublicRateLimitPolicy,
  identifier: string,
) {
  const now = Date.now();
  const windowMs = policy.windowSeconds * 1000;
  const resetAt = Math.floor(now / windowMs) * windowMs + windowMs;
  const bucketKey = `${policy.name}:${identifier}`;
  const current = buckets.get(bucketKey);
  const bucket = current?.resetAt === resetAt
    ? current
    : { count: 0, resetAt };

  bucket.count += 1;
  buckets.set(bucketKey, bucket);

  if (buckets.size > MAX_BUCKETS) {
    for (const [key, value] of buckets) {
      if (value.resetAt <= now || buckets.size > MAX_BUCKETS) {
        buckets.delete(key);
      }
    }
  }

  if (bucket.count > policy.limit) {
    throw new PublicRateLimitError(
      Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    );
  }

  return {
    remaining: Math.max(0, policy.limit - bucket.count),
    resetAt: new Date(bucket.resetAt),
  };
}
