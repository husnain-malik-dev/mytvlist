/** Hosts users may attach images from (UploadThing + TMDB + legacy hosts). */
const EXACT_HOSTS = new Set(["utfs.io", "image.tmdb.org", "i.ibb.co", "links.papareact.com"]);

/**
 * UploadThing v7 serves files from `https://<appId>.ufs.sh/f/<key>` (the
 * `ufsUrl` field); older files live on utfs.io.
 */
export function isAllowedImageUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return false;
  const host = url.hostname.toLowerCase();
  return EXACT_HOSTS.has(host) || /^[a-z0-9-]+\.ufs\.sh$/.test(host);
}
