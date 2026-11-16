type HeaderSource = { get(name: string): string | null };

/**
 * Best-effort client IP for rate limiting.
 *
 * `cf-connecting-ip` is set by Cloudflare and cannot be forged by the client,
 * so it always wins. The first `x-forwarded-for` entry is client-controlled,
 * so it is only used when no trusted header exists (e.g. local development).
 */
export function getClientIp(headers: HeaderSource): string {
  const cloudflareIp = headers.get("cf-connecting-ip")?.trim();
  if (cloudflareIp) return cloudflareIp;

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}
