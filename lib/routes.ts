export type MediaType = "movie" | "tv";

export function getTitlePath(
  mediaType: MediaType,
  title: string | undefined,
  id: number | string,
) {
  const safeTitle = encodeURIComponent(title || "untitled");
  return `/title/${mediaType}/${safeTitle}/${id}`;
}
