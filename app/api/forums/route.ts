import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { getForumFeed } from "@/lib/forum-data";
import { getForumCursor, type ForumSort } from "@/lib/forum";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const query = getForumCursor(request.nextUrl.searchParams.get("q") || "").slice(0, 100);
  const cursor = request.nextUrl.searchParams.get("cursor");
  const sortValue = request.nextUrl.searchParams.get("sort");
  const sort: ForumSort = sortValue === "active" ? "active" : "new";
  const user = await currentUser();

  try {
    const data = await getForumFeed({ query, cursor, sort, viewerId: user?.id || null });
    return NextResponse.json(data, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Forum feed request failed:", error);
    return NextResponse.json({ message: "Unable to load more discussions." }, { status: 500 });
  }
}
