import { CreatePostCard } from "@/components/CreatePost";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import React from "react";
import prisma from "../db/prisma";
import Link from "next/link";
import { Search, MessageCircle, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

type ForumPageProps = {
  searchParams?: { q?: string | string[]; page?: string | string[] };
};

const PAGE_SIZE = 12;

function getQueryValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value || "").trim();
}

function extractPlainText(jsonString: string): string {
  try {
    const content: unknown = JSON.parse(jsonString);
    let text = "";

    const traverse = (node: unknown) => {
      if (!node || typeof node !== "object") return;
      const record = node as Record<string, unknown>;
      if (typeof record.text === "string") text += `${record.text} `;
      if (Array.isArray(record.content)) record.content.forEach(traverse);
    };

    traverse(content);
    return text.trim();
  } catch {
    return "";
  }
}

async function ForumPage({ searchParams }: ForumPageProps) {
  const query = getQueryValue(searchParams?.q).slice(0, 100);
  const requestedPage = Number.parseInt(getQueryValue(searchParams?.page) || "1", 10);
  const page = Math.max(1, Number.isFinite(requestedPage) ? requestedPage : 1);
  const skip = (page - 1) * PAGE_SIZE;

  const where = query
    ? {
        OR: [
          { title: { contains: query, mode: "insensitive" as const } },
          {
            user: {
              userName: { contains: query, mode: "insensitive" as const },
            },
          },
        ],
      }
    : undefined;

  const [posts, total] = await prisma.$transaction([
    prisma.post.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: PAGE_SIZE,
      include: {
        user: true,
        _count: { select: { comments: true } },
      },
    }),
    prisma.post.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const makePageHref = (nextPage: number) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    params.set("page", String(nextPage));
    return `/forums?${params.toString()}`;
  };

  return (
    <div className="mx-auto mt-24 mb-40 max-w-7xl px-4 sm:px-8 md:px-12 lg:px-16">
      <div className="mb-8">
        <h1 className="mb-2 text-3xl font-bold text-white">Forum Discussions</h1>
        <p className="text-gray-400">Talk about any TV/Movie in the forum discussions</p>
      </div>

      <div className="mb-8">
        <CreatePostCard />
      </div>

      <form action="/forums" method="get" className="mb-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
          <Input
            name="q"
            defaultValue={query}
            maxLength={100}
            placeholder="Search discussions..."
            aria-label="Search discussions"
            className="rounded-full border-gray-700 bg-gray-800 pl-10 text-white placeholder-gray-400"
          />
        </div>
      </form>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {posts.length > 0 ? (
          posts.map((post) => {
            const profile = post.user?.userName || post.userId || "unknown";
            const preview = post.textContent
              ? extractPlainText(post.textContent).slice(0, 150)
              : "";

            return (
              <Card key={post.id} className="border-gray-700 bg-gray-800 transition-all duration-300 hover:bg-gray-750 hover:shadow-lg hover:shadow-purple-500/10">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={post.user?.imageUrl || ""} />
                        <AvatarFallback className="bg-purple-600 text-white">
                          {post.user?.userName?.[0]?.toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <Link href={`/my-list/${encodeURIComponent(profile)}`} className="text-sm font-medium text-white hover:text-purple-400">
                          {post.user?.userName || "Unknown"}
                        </Link>
                        <div className="flex items-center text-xs text-gray-400">
                          <Clock className="mr-1 h-3 w-3" aria-hidden="true" />
                          {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                        </div>
                      </div>
                    </div>
                    <Badge variant="secondary" className="border-purple-600/30 bg-purple-600/20 text-purple-300">
                      Discussion
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <Link href={`/forums/${post.id}`}>
                    <h3 className="mb-2 line-clamp-2 text-lg font-semibold text-white hover:text-purple-400">
                      {post.title}
                    </h3>
                  </Link>

                  {preview && (
                    <p className="mb-3 line-clamp-3 text-sm text-gray-400">
                      {preview}{preview.length === 150 ? "..." : ""}
                    </p>
                  )}

                  <div className="flex items-center justify-between text-sm text-gray-400">
                    <div className="flex items-center">
                      <MessageCircle className="mr-1 h-4 w-4" aria-hidden="true" />
                      <span>{post._count.comments} replies</span>
                    </div>
                    <Link href={`/forums/${post.id}`} className="text-sm font-medium text-purple-400 hover:text-purple-300">
                      Read more →
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })
        ) : (
          <div className="col-span-full py-20 text-center">
            <div className="mb-4 text-6xl" aria-hidden="true">📭</div>
            <h3 className="mb-2 text-2xl font-semibold text-white">No discussions yet</h3>
            <p className="text-gray-400">Be the first to start a conversation!</p>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-between">
          {page > 1 ? <Link href={makePageHref(page - 1)} className="text-purple-400 hover:text-purple-300">Previous</Link> : <span />}
          <span className="text-sm text-gray-400">Page {page} of {totalPages}</span>
          {page < totalPages ? <Link href={makePageHref(page + 1)} className="text-purple-400 hover:text-purple-300">Next</Link> : <span />}
        </div>
      )}
    </div>
  );
}

export default ForumPage;
