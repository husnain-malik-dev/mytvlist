import { ArrowLeft, Film, ListVideo, Star, Tv, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { currentUser } from "@clerk/nextjs/server";
import { getPrisma } from "@/app/db/prisma";
import WatchlistItem, {
  type WatchlistEntry,
} from "@/components/WatchlistItem";
import { getAuthenticatedDatabaseUser } from "@/lib/auth";
import { getShowById } from "@/lib/getMovies";
import type { MediaType } from "@/lib/routes";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ page?: string | string[] }>;
};

const PAGE_SIZE = 12;

function parsePage(value?: string | string[]) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  return Math.max(1, Number.parseInt(rawValue || "1", 10) || 1);
}

function getMediaType(value: string): MediaType | null {
  return value === "movie" || value === "tv" ? value : null;
}

async function loadWatchlistEntry(userList: {
  id: string;
  userId: string;
  mediaType: string;
  showId: string;
  showRating: number;
}): Promise<WatchlistEntry> {
  const mediaType = getMediaType(userList.mediaType);

  if (!mediaType) {
    return { ...userList, mediaType: null, details: null };
  }

  try {
    return {
      ...userList,
      mediaType,
      details: await getShowById(mediaType, userList.showId),
    };
  } catch {
    return { ...userList, mediaType, details: null };
  }
}

async function Page({ params, searchParams }: PageProps) {
  const [resolvedParams, resolvedSearchParams] = await Promise.all([params, searchParams]);
  const [viewer, profileUser] = await Promise.all([
    currentUser(),
    getPrisma().user.findFirst({
      where: {
        OR: [{ userName: resolvedParams.id }, { id: resolvedParams.id }],
      },
      select: {
        id: true,
        userName: true,
        imageUrl: true,
      },
    }),
  ]);

  const isOwnProfile =
    !!viewer && (resolvedParams.id === viewer.id || resolvedParams.id === viewer.username);
  const user = profileUser || (isOwnProfile ? (await getAuthenticatedDatabaseUser()).databaseUser : null);

  if (!user) notFound();

  const page = parsePage(resolvedSearchParams?.page);
  const skip = (page - 1) * PAGE_SIZE;
  const where = { userId: user.id };

  const [userLists, summary, distribution] = await getPrisma().$transaction([
    getPrisma().userlist.findMany({
      where,
      orderBy: { id: "asc" },
      skip,
      take: PAGE_SIZE,
      select: {
        id: true,
        userId: true,
        mediaType: true,
        showId: true,
        showRating: true,
      },
    }),
    getPrisma().userlist.aggregate({
      where,
      _count: true,
      _avg: { showRating: true },
    }),
    getPrisma().userlist.groupBy({
      by: ["mediaType"],
      where,
      orderBy: { mediaType: "asc" },
      _count: true,
    }),
  ]);

  const entries = await Promise.all(userLists.map(loadWatchlistEntry));
  const total = summary._count;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const profilePath = `/my-list/${encodeURIComponent(resolvedParams.id)}`;
  const viewerId = viewer?.id || "";
  const displayName = user.userName || resolvedParams.id;
  const profileImageUrl = user.imageUrl || (isOwnProfile ? viewer?.imageUrl : null);
  const movieCount = distribution.find((item) => item.mediaType === "movie")?._count || 0;
  const tvCount = distribution.find((item) => item.mediaType === "tv")?._count || 0;
  const averageRating = summary._avg.showRating?.toFixed(1) || "—";

  return (
    <main className="min-h-screen bg-background pb-20 pt-[72px]">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <header className="border-b border-border/70 py-8 sm:py-12">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to discovery
          </Link>

          <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-primary/30 bg-primary/10 text-lg font-black text-primary sm:h-16 sm:w-16">
                {profileImageUrl ? (
                  <Image
                    src={profileImageUrl}
                    alt={`${displayName} profile`}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                ) : (
                  displayName.slice(0, 1).toUpperCase()
                )}
              </div>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.3em] text-primary">
                  {isOwnProfile ? "Your collection" : "Public collection"}
                </p>
                <h1 className="mt-1 text-3xl font-black tracking-tight text-foreground sm:text-5xl">
                  {displayName}&apos;s <span className="text-primary">watchlist</span>
                </h1>
                <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="h-4 w-4" aria-hidden="true" />
                  {total} saved {total === 1 ? "title" : "titles"}
                </p>
              </div>
            </div>

          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Saved titles" value={total.toString()} icon={<ListVideo className="h-4 w-4" />} />
            <StatCard label="Movies" value={movieCount.toString()} icon={<Film className="h-4 w-4" />} />
            <StatCard label="TV series" value={tvCount.toString()} icon={<Tv className="h-4 w-4" />} />
            <StatCard label="Average score" value={averageRating} icon={<Star className="h-4 w-4 fill-current" />} />
          </div>
        </header>

        <section className="pt-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.28em] text-primary">
                Library
              </p>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-foreground">
                Saved titles
              </h2>
            </div>
            {totalPages > 1 && (
              <p className="text-xs font-semibold text-muted-foreground">
                Page {page} of {totalPages}
              </p>
            )}
          </div>

          {entries.length > 0 ? (
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {entries.map((entry, index) => (
                <WatchlistItem
                  key={entry.id}
                  entry={entry}
                  position={skip + index + 1}
                  canManage={viewerId === user.id}
                />
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-dashed border-border bg-card/35 px-6 py-16 text-center">
              <ListVideo className="mx-auto h-9 w-9 text-muted-foreground" aria-hidden="true" />
              <h3 className="mt-4 text-xl font-extrabold text-foreground">
                This watchlist is empty
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                {isOwnProfile
                  ? "Save a title from its details page and it will appear here."
                  : "There are no saved titles to show yet."}
              </p>
              {isOwnProfile && (
                <Link
                  href="/"
                  className="mt-6 inline-flex rounded-full bg-primary px-4 py-2.5 text-xs font-extrabold text-primary-foreground transition hover:bg-primary/90"
                >
                  Start discovering
                </Link>
              )}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-7 flex items-center justify-between border-t border-border/70 pt-5">
              {page > 1 ? (
                <Link
                  className="rounded-full border border-border px-4 py-2 text-xs font-bold text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                  href={`${profilePath}?page=${page - 1}`}
                >
                  Previous
                </Link>
              ) : (
                <span />
              )}
              <span className="text-xs font-semibold text-muted-foreground">
                {skip + 1}–{Math.min(skip + entries.length, total)} of {total}
              </span>
              {page < totalPages ? (
                <Link
                  className="rounded-full border border-primary/40 px-4 py-2 text-xs font-bold text-primary transition-colors hover:bg-primary/10"
                  href={`${profilePath}?page=${page + 1}`}
                >
                  Next
                </Link>
              ) : (
                <span />
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card/45 p-4">
      <div className="flex items-center gap-2 text-primary">{icon}</div>
      <p className="mt-3 text-2xl font-black tracking-tight text-foreground">{value}</p>
      <p className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </p>
    </div>
  );
}

export default Page;
