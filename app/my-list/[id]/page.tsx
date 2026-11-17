import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { auth } from "@clerk/nextjs/server";
import { getPrisma } from "@/app/db/prisma";
import ListPrivacyToggle from "@/components/ListPrivacyToggle";
import ListSortMenu from "@/components/ListSortMenu";
import ReviewCard from "@/components/reviews/ReviewCard";
import StatusTabsScroller from "@/components/StatusTabsScroller";
import WatchlistItem, { type WatchlistEntry } from "@/components/WatchlistItem";
import { getAuthenticatedDatabaseUser } from "@/lib/auth";
import { getShowById } from "@/lib/getMovies";
import { getUserReviews } from "@/lib/review-data";
import { daysBetween, formatEpisodeCode, getUpNextState, isoDay } from "@/lib/episodes";
import { loadTitleSnapshots, snapshotKey } from "@/lib/title-cache";
import { hasKnownProgress } from "@/lib/up-next";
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
  tab?: string | string[];
  status?: string | string[];
  type?: string | string[];
  sort?: string | string[];
};

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<SearchParams>;
};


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
  // Capped per request so a large legacy list can't stall a single page load;
  // the rest fill in on the next visits.
  const missing = rows
    .filter((row) => !row.title && (row.mediaType === "movie" || row.mediaType === "tv"))
    .slice(0, 24);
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

/**
 * "Next: S2 E3" / "New episodes" hints for TV rows, read from the shared title
 * cache only (filled by Up Next), so the list page makes no extra TMDB calls.
 */
async function getUpNextHints(entries: WatchlistEntry[]): Promise<Map<string, NonNullable<WatchlistEntry["upNext"]>>> {
  const hints = new Map<string, NonNullable<WatchlistEntry["upNext"]>>();
  const tracked = entries.filter(
    (entry) =>
      entry.mediaType === "tv" &&
      (entry.status === "WATCHING" || entry.status === "COMPLETED" || entry.status === "ON_HOLD") &&
      hasKnownProgress(entry.status, entry.episodesWatched),
  );
  if (tracked.length === 0) return hints;

  try {
    const { snapshots } = await loadTitleSnapshots(
      tracked.map((entry) => ({ mediaType: "tv" as const, showId: entry.showId })),
      { fetchBudget: 0 },
    );
    const today = isoDay(new Date());
    for (const entry of tracked) {
      const snapshot = snapshots.get(snapshotKey("tv", entry.showId));
      if (snapshot?.kind !== "tv") continue;
      const state = getUpNextState(snapshot, entry.episodesWatched ?? 0, today);
      if (state.kind === "next") {
        const code = formatEpisodeCode(state.position);
        hints.set(entry.id, entry.status === "COMPLETED"
          ? { kind: "returning", code, text: state.isSeasonStart ? `Season ${state.position.season} is out` : "New episodes out" }
          : { kind: "next", code, text: `Next: ${code}` });
      } else if (state.kind === "caught-up" && state.upcoming?.airDate && entry.status !== "COMPLETED") {
        const days = daysBetween(today, state.upcoming.airDate);
        if (days >= 0 && days <= 30) {
          hints.set(entry.id, { kind: "upcoming", code: formatEpisodeCode(state.upcoming), text: `Caught up · new episode ${days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`}` });
        }
      }
    }
  } catch (error) {
    logger.warn("watchlist_up_next_hints_failed", { error: String(error) });
  }
  return hints;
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
  if (!user && viewerId) {
    // A brand-new account may not have a database row yet (the Clerk webhook
    // can be late or not configured). If the signed-in viewer is opening their
    // own list, by id or by username, create the row now instead of a 404.
    const { clerkUser, databaseUser } = await getAuthenticatedDatabaseUser({ allowSuspended: true });
    const ownIdentifiers = [clerkUser.id, clerkUser.username].filter(Boolean).map((value) => value!.toLowerCase());
    if (ownIdentifiers.includes(identifier.toLowerCase())) user = databaseUser;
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
      <main className="min-h-screen bg-background pb-20 pt-16">
        <div className="mx-auto max-w-xl px-4 py-24 text-center">
          <Lock className="mx-auto h-6 w-6 text-muted-foreground" aria-hidden="true" />
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-foreground">This list is private</h1>
          <p className="mt-2 text-[15px] text-muted-foreground">
            {displayName} has chosen not to share it.
          </p>
          <Link href="/" className="mt-7 inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85">
            Discover titles
          </Link>
        </div>
      </main>
    );
  }

  const showReviews = first(query.tab) === "reviews";
  const statusParam = first(query.status);
  const status: WatchStatus | null = isWatchStatus(statusParam) ? statusParam : null;
  const typeParam = first(query.type);
  const mediaType: MediaType | null = typeParam === "movie" || typeParam === "tv" ? typeParam : null;
  const sort = parseWatchlistSort(first(query.sort));

  const baseWhere = { userId: user.id };
  const where: Prisma.UserlistWhereInput = {
    ...baseWhere,
    ...(status ? { status } : {}),
    ...(mediaType ? { mediaType } : {}),
  };

  const prisma = getPrisma();
  // The whole list renders on one page: no pagination.
  const [rows, summary, byType, byStatus, reviewKeys, reviews] = await Promise.all([
    prisma.userlist.findMany({
      where,
      orderBy: getOrderBy(sort),
    }),
    prisma.userlist.aggregate({ where: baseWhere, _count: true, _avg: { showRating: true } }),
    prisma.userlist.groupBy({ by: ["mediaType"], where: baseWhere, orderBy: { mediaType: "asc" }, _count: true }),
    prisma.userlist.groupBy({ by: ["status"], where: baseWhere, orderBy: { status: "asc" }, _count: true }),
    // Which titles this member reviewed: the tab count and "Reviewed" markers.
    prisma.review.findMany({ where: { userId: user.id, deletedAt: null }, select: { mediaType: true, showId: true } }),
    showReviews ? getUserReviews(user.id, viewerId ?? null) : Promise.resolve([]),
  ]);
  const reviewed = new Set(reviewKeys.map((key) => `${key.mediaType}:${key.showId}`));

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

  const upNextHints = await getUpNextHints(entries);
  for (const entry of entries) {
    entry.upNext = upNextHints.get(entry.id) ?? null;
    entry.reviewed = reviewed.has(`${entry.mediaType}:${entry.showId}`);
  }

  const total = summary._count;
  const movieCount = byType.find((item) => item.mediaType === "movie")?._count || 0;
  const tvCount = byType.find((item) => item.mediaType === "tv")?._count || 0;
  const statusCounts = new Map(byStatus.map((item) => [item.status, item._count]));
  const averageRating = summary._avg.showRating?.toFixed(1) || "—";

  const reviewsHref = `${profilePath}?tab=reviews`;
  const hrefWith = (changes: Partial<Record<"status" | "type" | "sort", string | null>>) => {
    const qs = new URLSearchParams();
    const next = {
      status: status as string | null,
      type: mediaType as string | null,
      sort: sort === "recent" ? null : sort,
      ...changes,
    };
    for (const [key, value] of Object.entries(next)) if (value) qs.set(key, value);
    return qs.size ? `${profilePath}?${qs}` : profilePath;
  };

  return (
    <main className="min-h-screen bg-background pb-24 pt-16">
      <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-5 pb-8 pt-10 sm:flex-row sm:items-end sm:justify-between sm:gap-6 sm:pb-10 sm:pt-20">
          <div className="flex items-center gap-4">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full sm:h-14 sm:w-14 bg-secondary text-lg font-medium text-muted-foreground ring-1 ring-border">
              {user.imageUrl ? (
                <Image src={user.imageUrl} alt="" fill sizes="56px" className="object-cover" />
              ) : (
                displayName.slice(0, 1).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-[28px] font-semibold tracking-[-0.03em] text-foreground sm:text-4xl">
                {isOwnProfile ? "Your list" : `${displayName}’s list`}
              </h1>
              <p className="mt-1 text-[13px] text-muted-foreground">
                {isOwnProfile && user.userName ? `@${user.userName} · ` : ""}
                {user.listIsPrivate ? "Private" : "Public"}
              </p>
            </div>
          </div>
          {isOwnProfile && <ListPrivacyToggle initialPrivate={user.listIsPrivate} />}
        </header>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-4">
          <Stat label="Titles" value={total.toString()} />
          <Stat label="Movies" value={movieCount.toString()} />
          <Stat label="Series" value={tvCount.toString()} />
          <Stat label="Average rating" value={averageRating} accent={averageRating !== "—"} />
        </dl>

        <section className="pt-10" aria-labelledby="library-heading">
          <h2 id="library-heading" className="sr-only">Saved titles</h2>

          <StatusTabsScroller>
              <StatusTab href={hrefWith({ status: null })} active={!status && !showReviews} label="All" count={total} />
              {WATCH_STATUSES.map((value) => (
                <StatusTab
                  key={value}
                  href={hrefWith({ status: value })}
                  active={!showReviews && status === value}
                  label={WATCH_STATUS_LABELS[value]}
                  count={statusCounts.get(value) || 0}
                />
              ))}
              <StatusTab href={reviewsHref} active={showReviews} label="Reviews" count={reviewKeys.length} />
          </StatusTabsScroller>

          {showReviews ? (
            reviews.length > 0 ? (
              <div className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-2">
                {reviews.map((review) => (
                  <ReviewCard key={review.id} review={review} isSignedIn={Boolean(viewerId)} showTitle />
                ))}
              </div>
            ) : (
              <div className="py-24 text-center">
                <h3 className="text-lg font-medium text-foreground">No reviews yet</h3>
                <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
                  {isOwnProfile
                    ? "Open any movie or show and use Write a review below the cast."
                    : `${displayName} hasn't written any reviews yet.`}
                </p>
              </div>
            )
          ) : (
          <>
          <div className="mt-4 flex items-center justify-between gap-2">
            <div className="flex shrink-0 rounded-full bg-secondary/60 p-0.5 text-[13px]" role="group" aria-label="Filter by type">
              {[
                { label: "All", value: null, active: !mediaType },
                { label: "Movies", value: "movie", active: mediaType === "movie" },
                { label: "Series", value: "tv", active: mediaType === "tv" },
              ].map((option) => (
                <Link
                  key={option.label}
                  href={hrefWith({ type: option.value })}
                  aria-current={option.active ? "true" : undefined}
                  className={`rounded-full px-3 py-1 transition-colors duration-200 sm:px-3.5 ${
                    option.active ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {option.label}
                </Link>
              ))}
            </div>
            <ListSortMenu
              current={sort}
              options={WATCHLIST_SORTS.map((value) => ({
                value,
                label: WATCHLIST_SORT_LABELS[value],
                href: hrefWith({ sort: value === "recent" ? null : value }),
              }))}
            />
          </div>

          {entries.length > 0 ? (
            <div className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-2">
              {entries.map((entry, index) => (
                <WatchlistItem key={entry.id} entry={entry} position={index + 1} canManage={isOwnProfile} />
              ))}
            </div>
          ) : (
            <div className="py-24 text-center">
              <h3 className="text-lg font-medium text-foreground">
                {total === 0 ? "Nothing here yet" : "Nothing matches these filters"}
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
                {total > 0
                  ? "Try a different status or type."
                  : isOwnProfile
                    ? "Find a movie or show and add it from its page."
                    : "There are no saved titles to show yet."}
              </p>
              {isOwnProfile && total === 0 && (
                <Link href="/" className="mt-7 inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85">
                  Discover titles
                </Link>
              )}
            </div>
          )}
          </>
          )}
        </section>
      </div>
    </main>
  );
}

function StatusTab({ href, active, label, count }: { href: string; active: boolean; label: string; count: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={`relative inline-flex items-center gap-1.5 whitespace-nowrap py-3 text-[13px] transition-colors duration-200 ${
        active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {label}
      <span className="font-mono text-[11px] text-muted-foreground">{count}</span>
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 -bottom-px h-px bg-foreground transition-opacity duration-200 ${active ? "opacity-100" : "opacity-0"}`}
      />
    </Link>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="min-w-0 bg-card px-4 py-3.5 sm:px-5 sm:py-4">
      <dt className="truncate text-[13px] text-muted-foreground">{label}</dt>
      <dd className={`mt-1 font-mono text-xl tracking-tight sm:text-2xl ${accent ? "text-rating" : "text-foreground"}`}>{value}</dd>
    </div>
  );
}

export default Page;
