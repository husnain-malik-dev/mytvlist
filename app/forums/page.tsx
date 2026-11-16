import Link from "next/link";
import { Search } from "lucide-react";
import { currentUser } from "@clerk/nextjs/server";
import { ForumComposer } from "@/components/ForumComposer";
import { ForumFeed } from "@/components/ForumFeed";
import { Button } from "@/components/ui/button";
import { getForumFeed } from "@/lib/forum-data";
import { getForumCursor, type ForumSort } from "@/lib/forum";

type ForumPageProps = {
  searchParams?: Promise<{ q?: string | string[]; sort?: string | string[] }>;
};

function valueOf(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value || "").trim();
}

export default async function ForumPage({ searchParams }: ForumPageProps) {
  const resolvedSearchParams = await searchParams;
  const query = getForumCursor(resolvedSearchParams?.q).slice(0, 100);
  const sort: ForumSort = valueOf(resolvedSearchParams?.sort) === "active" ? "active" : "new";
  const user = await currentUser();
  const feed = await getForumFeed({ query, sort, viewerId: user?.id || null });
  const tabHref = (nextSort: ForumSort) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    params.set("sort", nextSort);
    return `/forums?${params.toString()}`;
  };

  return (
    <main className="mx-auto mt-24 mb-32 max-w-4xl px-4 sm:px-6">
      <section className="mb-8 pt-6 sm:pt-10">
        <p className="mb-2 text-[13px] text-muted-foreground">Community</p>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div><h1 className="text-3xl font-semibold tracking-[-0.03em] text-foreground sm:text-4xl">Discussions</h1><p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">A place to talk about the movies and series you love, discover new recommendations, and meet fellow viewers.</p></div>
          <Button asChild variant="outline" size="sm" className="w-fit"><Link href="/forums/create">Open full editor</Link></Button>
        </div>
      </section>

      <div className="mb-8"><ForumComposer /></div>

      <section aria-label="Forum discussions">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex w-fit rounded-full bg-secondary/60 p-0.5">
            <Link href={tabHref("new")} className={`rounded-full px-4 py-1.5 text-[13px] transition-colors duration-200 ${sort === "new" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}>Newest</Link>
            <Link href={tabHref("active")} className={`rounded-full px-4 py-1.5 text-[13px] transition-colors duration-200 ${sort === "active" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}>Active</Link>
          </div>
          <form action="/forums" method="get" className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input name="q" defaultValue={query} maxLength={100} placeholder="Search discussions" aria-label="Search discussions" className="h-9 w-full rounded-full border border-input bg-secondary/60 pl-10 pr-4 text-[13px] text-foreground outline-none transition-colors placeholder:text-muted-foreground/80 hover:border-foreground/15 focus:border-foreground/30" />
            <input type="hidden" name="sort" value={sort} />
          </form>
        </div>
        <ForumFeed initialItems={feed.items} initialCursor={feed.nextCursor} query={query} sort={sort} />
      </section>
    </main>
  );
}
