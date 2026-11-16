import type { MetadataRoute } from "next";
import { getPrisma } from "@/app/db/prisma";
import { getAppUrl } from "@/lib/env";
import {
  getPopularMovies,
  getPopularTv,
  getTopRatedMovies,
  getTopRatedTv,
  getTrendingMovies,
  getTrendingTv,
} from "@/lib/getMovies";
import { logger } from "@/lib/logger";
import { getTitlePath } from "@/lib/routes";
import type { Movie } from "@/typings";

// Rebuilt at most hourly; each data source is optional so a TMDB or database
// outage still yields a valid sitemap with the static pages.
export const revalidate = 3600;

const STATIC_PATHS = ["", "/forums", "/about", "/faq", "/blog", "/privacy-policy", "/terms-of-use"];

async function getTitleEntries(baseUrl: string): Promise<MetadataRoute.Sitemap> {
  // Wrapped in async functions so a synchronous throw (e.g. missing API key
  // at build time) becomes a rejected promise instead of breaking the sitemap.
  const sources: [() => Promise<Movie[]>, "movie" | "tv"][] = [
    [async () => getTrendingMovies(), "movie"],
    [async () => getPopularMovies(), "movie"],
    [async () => getTopRatedMovies(), "movie"],
    [async () => getTrendingTv(), "tv"],
    [async () => getPopularTv(), "tv"],
    [async () => getTopRatedTv(), "tv"],
  ];
  const settled = await Promise.allSettled(sources.map(([load]) => load()));
  const seen = new Set<string>();
  const entries: MetadataRoute.Sitemap = [];

  settled.forEach((result, index) => {
    if (result.status !== "fulfilled") return;
    const mediaType = sources[index][1];
    for (const item of result.value) {
      const key = `${mediaType}:${item.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      entries.push({
        url: `${baseUrl}${getTitlePath(mediaType, item.title || item.name, item.id)}`,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  });
  return entries;
}

async function getForumEntries(baseUrl: string): Promise<MetadataRoute.Sitemap> {
  try {
    const posts = await getPrisma().post.findMany({
      where: { deletedAt: null },
      orderBy: { lastActivityAt: "desc" },
      take: 1000,
      select: { id: true, lastActivityAt: true },
    });
    return posts.map((post) => ({
      url: `${baseUrl}/forums/${post.id}`,
      lastModified: post.lastActivityAt,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    }));
  } catch (error) {
    logger.error("sitemap_forum_entries_failed", error);
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getAppUrl();
  const staticEntries: MetadataRoute.Sitemap = STATIC_PATHS.map((path) => ({
    url: `${baseUrl}${path}`,
    changeFrequency: path === "" || path === "/forums" ? "daily" : "monthly",
    priority: path === "" ? 1 : path === "/forums" ? 0.8 : 0.4,
  }));

  const [titles, forums] = await Promise.all([getTitleEntries(baseUrl), getForumEntries(baseUrl)]);
  return [...staticEntries, ...titles, ...forums];
}
