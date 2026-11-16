import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Film, ListVideo, Lock, Star, Tv } from "lucide-react";
import { auth } from "@clerk/nextjs/server";
import { getPrisma } from "@/app/db/prisma";
import ListPrivacyToggle from "@/components/ListPrivacyToggle";
import PageNavigation, { parsePageParam } from "@/components/PageNavigation";
import WatchlistItem, { type WatchlistEntry } from "@/components/WatchlistItem";
import { getAuthenticatedDatabaseUser } from "@/lib/auth";
import { getShowById } from "@/lib/getMovies";
import { logger } from "@/lib/logger";
import type { MediaType } from "@/lib/routes";
import {
  isWatchStatus,
  parseWatchlistSort,
  WATCH_STATUS_LABELS,
  WATCH_STATUSES,
  WATCHLIST_SORT_LABELS,
  WATCHLIST_SORTS,
  type WatchlistSort,
  type WatchStatus,
} from "@/lib/watchlist";
import type { Prisma } from "@/generated/prisma/client";

type SearchParams = {
  page?: string | string[];
  status?: string | string[];
  type?: string | string[];
  sort?: string | string[];
};

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<SearchParams>;
};

const PAGE_SIZE = 12;

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

function decodeProfileId(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

async function findProfileUser(identifier: string) {
  return getPrisma().user.findFirst({
    where: {
      OR: [
        { id: identifier },
        { userName: { equals: identifier, mode: "insensitive" } },
      ],
    },
    select: { id: true, userName: true, imageUrl: true, listIsPrivate: true },
  });
}

function getOrderBy(sort: WatchlistSort): Prisma.UserlistOrderByWithRelationInput[] {
  switch (sort) {
    case "updated":
      return [{ updatedAt: "desc" }, { id: "desc" }];
    case "rating":
      return [{ showRating: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }];
    case "title":
      return [{ title: { sort: "asc", nulls: "last" } }, { id: "asc" }];
    default:
      return [{ createdAt: "desc" }, { id: "desc" }];
  }
}

/**
 * Rows saved before titles were snapshotted have no title/poster. Fill them in
 * once from TMDB so later visits (and sorting by title) need no API calls.
 */
async function backfillSnapshots<T extends { id: string; mediaType: string; showId: string; title: string | null }>(rows: T[]) {
  const missing = rows.filter((row) => !row.title && (row.mediaType === "movie" || row.mediaType === "tv"));
  if (missing.length === 0) return rows;

  const updates = await Promise.all(
    missing.map(async (row) => {
      try {
        const details = await getShowById(row.mediaType as MediaType, row.showId);
        const releaseDate = details.release_date || details.first_air_date;
        const data = {
          title: details.title || details.name || null,
          posterPath: details.poster_path || null,
          releaseYear: releaseDate ? Number.parseInt(releaseDate.slice(0, 4), 10) || null : null,
          totalEpisodes: row.mediaType === "tv" ? details.number_of_episodes ?? null : null,
        };
        await getPrisma().userlist.update({ where: { id: row.id }, data });
        return [row.id, data] as const;
      } catch (error) {
        logger.warn("watchlist_backfill_failed", { id: row.id, error: String(error) });
        return null;
      }
    }),
  );

  const byId = new Map(updates.filter((update) => update !== null));
  return rows.map((row) => ({ ...row, ...(byId.get(row.id) ?? {}) }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const identifier = decodeProfileId((await params).id);
  const user = await findProfileUser(identifier).catch(() => null);
  const name = user?.userName || identifier;
  return {
    title: `${name}'s watchlist`,
    robots: { index: false, follow: false },
  };
}

async function Page({ params, searchParams }: PageProps) {
  const [resolvedParams, query = {}] = await Promise.all([params, searchParams]);
  const identifier = decodeProfileId(resolvedParams.id);
  const [{ userId: viewerId }, profileUser] = await Promise.all([auth(), findProfileUser(identifier)]);

  let user = profileUser;
  if (!user && viewerId && identifier === viewerId) {
    // First visit before the Clerk webhook created the row: create it now.
    user = (await getAuthenticatedDatabaseUser({ allowSuspended: true })).databaseUser;
  }
  if (!user) notFound();

  const isOwnProfile = viewerId === user.id;

  // One canonical address per profile: prefer the username over the raw id.
  if (user.userName && identifier !== user.userName) {
    const qs = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      const single = first(value);
      if (single) qs.set(key, single);
    }
    redirect(`/my-list/${encodeURIComponent(user.userName)}${qs.size ? `?${qs}` : ""}`);
  }

  const displayName = user.userName || "This member";
  const profilePath = `/my-list/${encodeURIComponent(user.userName || user.id)}`;

  if (user.listIsPrivate && !isOwnProfile) {
    return (
      <main className="min-h-screen bg-background pb-20 pt-[72px]">
        <div className="mx-auto max-w-xl px-4 py-24 text-center">
          <Lock className="mx-auto h-9 w-9 text-muted-foreground" aria-hidden="true" />
          <h1 className="mt-4 text-2xl font-black text-foreground">This watchlist is private</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {displayName} has chosen not to share their list.
          </p>
          <Link href="/" className="mt-6 inline-flex rounded-full bg-primary px-4 py-2.5 text-xs font-extrabold text-primary-foreground">
            Back to discovery
          </Link>
        </div>
      </main>
    );
  }

  const statusParam = first(query.status);
  const status: WatchStatus | null = isWatchStatus(statusParam) ? statusParam : null;
  const typeParam = first(query.type);
  const mediaType: MediaType | null = typeParam === "movie" || typeParam === "tv" ? typeParam : null;
  const sort = parseWatchlistSort(first(query.sort));
  const page = parsePageParam(query.page);

  const baseWhere = { userId: user.id };
  const where: Prisma.UserlistWhereInput = {
    ...baseWhere,
    ...(status ? { status } : {}),
    ...(mediaType ? { mediaType } : {}),
  };

  const prisma = getPrisma();
  const [rows, filteredCount, summary, byType, byStatus] = await Promise.all([
    prisma.userlist.findMany({
      where,
      orderBy: getOrderBy(sort),
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.userlist.count({ where }),
    prisma.userlist.aggregate({ where: baseWhere, _count: true, _avg: { showRating: true } }),
    prisma.userlist.groupBy({ by: ["mediaType"], where: baseWhere, orderBy: { mediaType: "asc" }, _count: true }),
    prisma.userlist.groupBy({ by: ["status"], where: baseWhere, orderBy: { status: "asc" }, _count: true }),
  ]);

  const entries: WatchlistEntry[] = (await backfillSnapshots(rows)).map((row) => ({
    id: row.id,
    mediaType: row.mediaType === "movie" || row.mediaType === "tv" ? row.mediaType : null,
    showId: row.showId,
    status: isWatchStatus(row.status) ? row.status : "PLAN_TO_WATCH",
    showRating: row.showRating,
    episodesWatched: row.episodesWatched,
    totalEpisodes: row.totalEpisodes,
    title: row.title,
    posterPath: row.posterPath,
    releaseYear: row.releaseYear,
  }));

  const total = summary._count;
  const totalPages = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE));
  const skip = (page - 1) * PAGE_SIZE;
  const movieCount = byType.find((item) => item.mediaType === "movie")?._count || 0;
  const tvCount = byType.find((item) => item.mediaType === "tv")?._count || 0;
  const statusCounts = new Map(byStatus.map((item) => [item.status, item._count]));
  const averageRating = summary._avg.showRating?.toFixed(1) || "—";

  const hrefWith = (changes: Partial<Record<"status" | "type" | "sort" | "page", string | null>>) => {
    const qs = new URLSearchParams();
    const next = {
      status: status as string | null,
      type: mediaType as string | null,
      sort: sort === "recent" ? null : sort,
      page: null as string | null,
      ...changes,
    };
    for (const [key, value] of Object.entries(next)) if (value) qs.set(key, value);
    return qs.size ? `${profilePath}?${qs}` : profilePath;
  };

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
                {user.imageUrl ? (
                  <Image src={user.imageUrl} alt={`${displayName} profile`} fill sizes="64px" className="object-cover" />
                ) : (
                  displayName.slice(0, 1).toUpperCase()
                )}
              </div>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.3em] text-primary">
                  {isOwnProfile ? (user.listIsPrivate ? "Your private collection" : "Your collection") : "Public collection"}
                </p>
                <h1 className="mt-1 text-3xl font-black tracking-tight text-foreground sm:text-5xl">
                  {displayName}&apos;s <span className="text-primary">watchlist</span>
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  {total} saved {total === 1 ? "title" : "titles"}
                </p>
              </div>
            </div>
            {isOwnProfile && <ListPrivacyToggle initialPrivate={user.listIsPrivate} />}
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Saved titles" value={total.toString()} icon={<ListVideo className="h-4 w-4" />} />
            <StatCard label="Movies" value={movieCount.toString()} icon={<Film className="h-4 w-4" />} />
            <StatCard label="TV series" value={tvCount.toString()} icon={<Tv className="h-4 w-4" />} />
            <StatCard label="Average score" value={averageRating} icon={<Star className="h-4 w-4 fill-current" />} />
          </div>
        </header>

        <section className="pt-8" aria-labelledby="library-heading">
          <h2 id="library-heading" className="sr-only">Saved titles</h2>

          <nav aria-label="Filter by status" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            <FilterChip href={hrefWith({ status: null })} active={!status} label="All" count={total} />
            {WATCH_STATUSES.map((value) => (
              <FilterChip
                key={value}
                href={hrefWith({ status: value })}
                active={status === value}
                label={WATCH_STATUS_LABELS[value]}
                count={statusCounts.get(value) || 0}
              />
            ))}
          </nav>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2" role="group" aria-label="Filter by type">
              <FilterChip href={hrefWith({ type: null })} active={!mediaType} label="All types" small />
              <FilterChip href={hrefWith({ type: "movie" })} active={mediaType === "movie"} label="Movies" small />
              <FilterChip href={hrefWith({ type: "tv" })} active={mediaType === "tv"} label="TV" small />
            </div>
            <div className="flex flex-wrap items-center gap-1 text-xs" role="group" aria-label="Sort">
              <span className="mr-1 font-semibold text-muted-foreground">Sort:</span>
              {WATCHLIST_SORTS.map((value) => (
                <Link
                  key={value}
                  href={hrefWith({ sort: value === "recent" ? null : value })}
                  aria-current={sort === value ? "true" : undefined}
                  className={`rounded-full px-3 py-1.5 font-bold transition-colors ${
                    sort === value ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {WATCHLIST_SORT_LABELS[value]}
                </Link>
              ))}
            </div>
          </div>

          {entries.length > 0 ? (
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {entries.map((entry, index) => (
                <WatchlistItem key={entry.id} entry={entry} position={skip + index + 1} canManage={isOwnProfile} />
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-dashed border-border bg-card/35 px-6 py-16 text-center">
              <ListVideo className="mx-auto h-9 w-9 text-muted-foreground" aria-hidden="true" />
              <h3 className="mt-4 text-xl font-extrabold text-foreground">
                {total === 0 ? "This watchlist is empty" : "Nothing matches these filters"}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                {total > 0
                  ? "Try a different status or type."
                  : isOwnProfile
                    ? "Save a title from its details page and it will appear here."
                    : "There are no saved titles to show yet."}
              </p>
              {isOwnProfile && total === 0 && (
                <Link href="/" className="mt-6 inline-flex rounded-full bg-primary px-4 py-2.5 text-xs font-extrabold text-primary-foreground transition hover:bg-primary/90">
                  Start discovering
                </Link>
              )}
            </div>
          )}

          <PageNavigation
            page={page}
            totalPages={totalPages}
            hrefForPage={(target) => hrefWith({ page: target === 1 ? null : String(target) })}
            summary={`${skip + 1}–${Math.min(skip + entries.length, filteredCount)} of ${filteredCount}`}
          />
        </section>
      </div>
    </main>
  );
}

function FilterChip({
  href,
  active,
  label,
  count,
  small,
}: {
  href: string;
  active: boolean;
  label: string;
  count?: number;
  small?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border font-bold transition-colors ${
        small ? "px-3 py-1.5 text-[11px]" : "px-3.5 py-2 text-xs"
      } ${
        active
          ? "border-primary/50 bg-primary/15 text-primary"
          : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
      }`}
    >
      {label}
      {count !== undefined && <span className="text-[10px] opacity-70">{count}</span>}
    </Link>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string; icon: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card/45 p-4">
      <div className="flex items-center gap-2 text-primary">{icon}</div>
      <p className="mt-3 text-2xl font-black tracking-tight text-foreground">{value}</p>
      <p className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
    </div>
  );
}

export default Page;
