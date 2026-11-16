export type MediaType = "movie" | "tv";

/**
 * URL-friendly slug: "Spider-Man: Homecoming" -> "spider-man-homecoming".
 * Non-Latin titles keep their letters (percent-encoded by the browser) rather
 * than collapsing to an empty string.
 */
export function slugifyTitle(title: string | undefined | null): string {
  const slug = (title || "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return slug || "untitled";
}

export function getTitlePath(
  mediaType: MediaType,
  title: string | undefined | null,
  id: number | string,
) {
  return `/title/${mediaType}/${encodeURIComponent(slugifyTitle(title))}/${id}`;
}
