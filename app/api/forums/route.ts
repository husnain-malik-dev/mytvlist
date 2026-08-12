import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { getForumFeed } from "@/lib/forum-data";
import { getForumCursor, type ForumSort } from "@/lib/forum";
import { consumeRateLimit, getRequestIdentifier, RateLimitError, rateLimits } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const query = getForumCursor(request.nextUrl.searchParams.get("q") || "").slice(0, 100);
  const cursor = request.nextUrl.searchParams.get("cursor");
  const sortValue = request.nextUrl.searchParams.get("sort");
  const sort: ForumSort = sortValue === "active" ? "active" : "new";
  const user = await currentUser();

  try {
    await consumeRateLimit(rateLimits.forumRead, user?.id || getRequestIdentifier(request));
    const data = await getForumFeed({ query, cursor, sort, viewerId: user?.id || null });
    return NextResponse.json(data, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    if (error instanceof RateLimitError) {
      return NextResponse.json({ message: error.message }, { status: 429, headers: { "Retry-After": String(error.retryAfter) } });
    }
    logger.error("forum_feed_failed", error);
    return NextResponse.json({ message: "Unable to load more discussions." }, { status: 500 });
  }
}
