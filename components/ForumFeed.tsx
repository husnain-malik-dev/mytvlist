"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock3, Loader2, MessageCircle, Search, Sparkles, TrendingUp } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ForumVoteButtons } from "@/components/ForumVoteButtons";
import { useToast } from "@/components/ui/use-toast";
import { getTitlePath } from "@/lib/routes";
import getImagePath from "@/lib/getImagePath";
import type { ForumPostSummary, ForumSort } from "@/lib/forum";

type ForumFeedProps = {
  initialItems: ForumPostSummary[];
  initialCursor: string | null;
  query: string;
  sort: ForumSort;
};

function displayName(user: ForumPostSummary["user"]) {
  return user?.userName || "Community member";
}

function initialFor(user: ForumPostSummary["user"]) {
  return displayName(user).slice(0, 1).toUpperCase();
}

function formatAge(value: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

export function ForumFeed({ initialItems, initialCursor, query, sort }: ForumFeedProps) {
  const [items, setItems] = useState(initialItems);
  const [nextCursor, setNextCursor] = useState(initialCursor);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  async function loadMore() {
    if (!nextCursor || isLoading) return;
    setIsLoading(true);
    try {
      const params = new URLSearchParams({ sort, cursor: nextCursor });
      if (query) params.set("q", query);
      const response = await fetch(`/api/forums?${params.toString()}`, { headers: { Accept: "application/json" } });
      const data = (await response.json()) as { items?: ForumPostSummary[]; nextCursor?: string | null; message?: string };
      if (!response.ok || !Array.isArray(data.items)) throw new Error(data.message || "Unable to load discussions");
      setItems((current) => [...current, ...data.items!]);
      setNextCursor(data.nextCursor || null);
    } catch (error) {
      toast({ title: "Couldn't load more", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/35 px-6 py-20 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary"><MessageCircle className="h-7 w-7" /></div>
          <h2 className="text-xl font-bold text-foreground">No discussions found</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Try a different search or start the first conversation in the community.</p>
        </div>
      ) : (
        items.map((post) => <ForumPostRow key={post.id} post={post} />)
      )}

      {nextCursor && (
        <div className="flex justify-center pt-4">
          <Button type="button" variant="outline" disabled={isLoading} onClick={loadMore} className="min-w-36 border-border">
            {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Loading...</> : "Load more"}
          </Button>
        </div>
      )}
      {!nextCursor && items.length > 0 && <p className="pt-4 text-center text-xs text-muted-foreground">You’re all caught up.</p>}
    </div>
  );
}

function ForumPostRow({ post }: { post: ForumPostSummary }) {
  const body = post.bodyText || "";
  const preview = body.length > 280 ? `${body.slice(0, 280).trim()}…` : body;
  const profile = post.user?.userName || post.user?.id;

  return (
    <article className="group rounded-2xl border border-border bg-card/70 p-4 shadow-lg shadow-black/5 transition-colors hover:border-primary/35 hover:bg-card sm:p-5">
      <div className="flex gap-3 sm:gap-4">
        <div className="hidden shrink-0 flex-col items-center gap-1 pt-1 sm:flex">
          <ForumVoteButtons target="post" targetId={post.id} initialScore={post.score} initialVote={post.viewerVote} compact />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <Avatar className="h-6 w-6">
              <AvatarImage src={post.user?.imageUrl || ""} alt="" />
              <AvatarFallback className="bg-primary/15 text-[10px] font-bold text-primary">{initialFor(post.user)}</AvatarFallback>
            </Avatar>
            {profile ? <Link href={`/my-list/${encodeURIComponent(profile)}`} className="font-semibold text-foreground hover:text-primary">{displayName(post.user)}</Link> : <span className="font-semibold text-foreground">{displayName(post.user)}</span>}
            <span>·</span>
            <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" />{formatAge(post.createdAt)}</span>
            {post.editedAt && <span>(edited)</span>}
          </div>

          <Link href={`/forums/${post.id}`} className="mt-3 block">
            <h2 className="text-lg font-bold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-xl">{post.title}</h2>
            {preview && <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm leading-6 text-muted-foreground">{preview}</p>}
          </Link>

          {post.linkedMediaTitle && post.linkedMediaType && post.linkedMediaId && (
            <Link href={getTitlePath(post.linkedMediaType as "movie" | "tv", post.linkedMediaTitle, post.linkedMediaId)} className="mt-3 inline-flex max-w-full items-center gap-2 rounded-lg border border-primary/20 bg-primary/10 px-2 py-1.5 text-xs font-semibold text-primary hover:bg-primary/15">
              {post.linkedMediaPoster ? <Image src={getImagePath(post.linkedMediaPoster, false, "w185")} alt="" width={20} height={28} className="h-7 w-5 rounded object-cover" /> : <Sparkles className="h-3.5 w-3.5" />}
              <span className="truncate">{post.linkedMediaTitle}</span>
              <ArrowUpRight className="h-3 w-3 shrink-0" />
            </Link>
          )}

          {post.imageString && <Link href={`/forums/${post.id}`} className="mt-4 block overflow-hidden rounded-xl border border-border"><Image src={post.imageString} alt="" width={1000} height={400} className="max-h-72 w-full object-cover transition-transform duration-500 group-hover:scale-[1.01]" /></Link>}

          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground sm:gap-5">
            <div className="sm:hidden"><ForumVoteButtons target="post" targetId={post.id} initialScore={post.score} initialVote={post.viewerVote} compact /></div>
            <Link href={`/forums/${post.id}`} className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"><MessageCircle className="h-4 w-4" />{post.replyCount} {post.replyCount === 1 ? "reply" : "replies"}</Link>
            <Link href={`/forums/${post.id}`} className="ml-auto inline-flex items-center gap-1 font-semibold text-primary opacity-80 transition-opacity hover:opacity-100">Open discussion <ArrowUpRight className="h-3.5 w-3.5" /></Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ForumFeedSkeleton() {
  return <div className="space-y-4">{[1, 2, 3].map((item) => <div key={item} className="h-52 animate-pulse rounded-2xl border border-border bg-card/60" />)}</div>;
}

export function ForumSortIcon({ sort }: { sort: ForumSort }) {
  return sort === "active" ? <TrendingUp className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />;
}
