import { NextRequest, NextResponse } from "next/server";
import { getSearchedMulti } from "@/lib/getMovies";
import { SearchSuggestion } from "@/typings";
import {
  consumeRateLimit,
  getRequestIdentifier,
  RateLimitError,
  rateLimits,
} from "@/lib/rate-limit";
import { logger } from "@/lib/logger";

const MAX_SUGGESTIONS = 8;

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("query")?.trim() || "";

  if (query.length < 2) {
    return NextResponse.json({ results: [] as SearchSuggestion[] });
  }

  if (query.length > 50) {
    return NextResponse.json(
      { error: "Search query must be 50 characters or fewer" },
      { status: 400 },
    );
  }

  try {
    // Shared, database-backed limit: an in-memory counter is per-isolate on
    // Cloudflare Workers and would not actually limit anything.
    await consumeRateLimit(rateLimits.search, getRequestIdentifier(request));
    const { results } = await getSearchedMulti(query);
    const suggestions: SearchSuggestion[] = results
      .filter(
        (result) =>
          result.media_type === "movie" || result.media_type === "tv",
      )
      .slice(0, MAX_SUGGESTIONS)
      .map((result) => ({
        id: result.id,
        mediaType: result.media_type as "movie" | "tv",
        title: result.title || result.name || "Untitled",
        posterPath: result.poster_path || result.backdrop_path || null,
        voteAverage: result.vote_average || 0,
      }));

    return NextResponse.json(
      { results: suggestions },
      {
        headers: {
          "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
        },
      },
    );
  } catch (error) {
    if (error instanceof RateLimitError) {
      return NextResponse.json({ error: error.message }, { status: 429, headers: { "Retry-After": String(error.retryAfter) } });
    }
    logger.error("search_suggestions_failed", error);
    return NextResponse.json(
      { error: "Search suggestions are temporarily unavailable" },
      { status: 502 },
    );
  }
}
