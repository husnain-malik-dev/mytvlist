import { getPrisma } from "@/app/db/prisma";
import type { MediaType } from "@/lib/routes";
import { progressBadge, summarizeRatings, type RatingSummary, type ReviewSort } from "@/lib/reviews";

export type ReviewView = {
  id: string;
  mediaType: MediaType;
  showId: string;
  body: string;
  containsSpoilers: boolean;
  likeCount: number;
  createdAt: Date;
  editedAt: Date | null;
  author: { id: string; name: string; imageUrl: string | null; profileHref: string | null };
  /** The reviewer's rating for this title, from their list. */
  rating: number | null;
  badge: string | null;
  likedByViewer: boolean;
  isOwn: boolean;
  /** Snapshot, for lists of reviews across titles. */
  title: string | null;
  posterPath: string | null;
};

type ReviewRow = {
  id: string;
  userId: string;
  mediaType: string;
  showId: string;
  body: string;
  containsSpoilers: boolean;
  likeCount: number;
  createdAt: Date;
  editedAt: Date | null;
  title: string | null;
  posterPath: string | null;
  user: { id: string; userName: string | null; imageUrl: string | null; listIsPrivate: boolean };
};

const reviewSelect = {
  id: true,
  userId: true,
  mediaType: true,
  showId: true,
  body: true,
  containsSpoilers: true,
  likeCount: true,
  createdAt: true,
  editedAt: true,
  title: true,
  posterPath: true,
  user: { select: { id: true, userName: true, imageUrl: true, listIsPrivate: true } },
} as const;

/** Attaches each reviewer's rating/progress and whether the viewer liked it. */
async function decorate(rows: ReviewRow[], viewerId: string | null): Promise<ReviewView[]> {
  if (rows.length === 0) return [];
  const prisma = getPrisma();
  const [entries, likes] = await Promise.all([
    prisma.userlist.findMany({
      where: {
        OR: rows.map((row) => ({ userId: row.userId, mediaType: row.mediaType, showId: row.showId })),
      },
      select: { userId: true, mediaType: true, showId: true, showRating: true, status: true, episodesWatched: true, totalEpisodes: true },
    }),
    viewerId
      ? prisma.reviewLike.findMany({
          where: { userId: viewerId, reviewId: { in: rows.map((row) => row.id) } },
          select: { reviewId: true },
        })
      : Promise.resolve([]),
  ]);

  const entryKey = (userId: string, mediaType: string, showId: string) => `${userId}|${mediaType}|${showId}`;
  const entryByKey = new Map(entries.map((entry) => [entryKey(entry.userId, entry.mediaType, entry.showId), entry]));
  const liked = new Set(likes.map((like) => like.reviewId));

  return rows.map((row) => {
    const entry = entryByKey.get(entryKey(row.userId, row.mediaType, row.showId)) ?? null;
    const name = row.user.userName || "Member";
    return {
      id: row.id,
      mediaType: row.mediaType === "movie" ? "movie" : "tv",
      showId: row.showId,
      body: row.body,
      containsSpoilers: row.containsSpoilers,
      likeCount: row.likeCount,
      createdAt: row.createdAt,
      editedAt: row.editedAt,
      author: {
        id: row.user.id,
        name,
        imageUrl: row.user.imageUrl,
        // Private lists also keep their reviews off the profile page.
        profileHref: row.user.listIsPrivate ? null : `/my-list/${encodeURIComponent(row.user.userName || row.user.id)}`,
      },
      rating: entry?.showRating ?? null,
      badge: progressBadge(entry),
      likedByViewer: liked.has(row.id),
      isOwn: viewerId === row.userId,
      title: row.title,
      posterPath: row.posterPath,
    };
  });
}

/** Ordered review ids for one title, sorted by the reviewer's list rating. */
async function idsByRating(
  mediaType: MediaType,
  showId: string,
  excludeUserId: string,
  direction: "highest" | "lowest",
  take: number,
  skip: number,
) {
  const prisma = getPrisma();
  const rows =
    direction === "highest"
      ? await prisma.$queryRaw<{ id: string }[]>`
          SELECT r."id" FROM "Review" r
          LEFT JOIN "Userlist" u ON u."userId" = r."userId" AND u."mediaType" = r."mediaType" AND u."showId" = r."showId"
          WHERE r."mediaType" = ${mediaType} AND r."showId" = ${showId} AND r."deletedAt" IS NULL AND r."userId" <> ${excludeUserId}
          ORDER BY u."showRating" DESC NULLS LAST, r."likeCount" DESC, r."createdAt" DESC
          LIMIT ${take} OFFSET ${skip}`
      : await prisma.$queryRaw<{ id: string }[]>`
          SELECT r."id" FROM "Review" r
          LEFT JOIN "Userlist" u ON u."userId" = r."userId" AND u."mediaType" = r."mediaType" AND u."showId" = r."showId"
          WHERE r."mediaType" = ${mediaType} AND r."showId" = ${showId} AND r."deletedAt" IS NULL AND r."userId" <> ${excludeUserId}
          ORDER BY u."showRating" ASC NULLS LAST, r."likeCount" DESC, r."createdAt" DESC
          LIMIT ${take} OFFSET ${skip}`;
  return rows.map((row) => row.id);
}

export type TitleReviews = {
  reviews: ReviewView[];
  /** The signed-in viewer's own review, shown pinned above the rest. */
  ownReview: ReviewView | null;
  /** All visible reviews, including the viewer's own. */
  total: number;
  /** Reviews in the sorted list (excludes the viewer's own). */
  listTotal: number;
};

export async function getTitleReviews({
  mediaType,
  showId,
  sort,
  page = 1,
  pageSize,
  viewerId,
}: {
  mediaType: MediaType;
  showId: string;
  sort: ReviewSort;
  page?: number;
  pageSize: number;
  viewerId: string | null;
}): Promise<TitleReviews> {
  const prisma = getPrisma();
  const base = { mediaType, showId, deletedAt: null };
  // An id no user has, so "exclude viewer" works for signed-out visitors too.
  const excludeUserId = viewerId ?? "__nobody__";
  const listWhere = { ...base, userId: { not: excludeUserId } };
  const skip = (Math.max(1, page) - 1) * pageSize;

  const [ownRow, listTotal, pageRows] = await Promise.all([
    viewerId
      ? prisma.review.findFirst({ where: { ...base, userId: viewerId }, select: reviewSelect })
      : Promise.resolve(null),
    prisma.review.count({ where: listWhere }),
    (async (): Promise<ReviewRow[]> => {
      if (sort === "highest" || sort === "lowest") {
        const ids = await idsByRating(mediaType, showId, excludeUserId, sort, pageSize, skip);
        if (ids.length === 0) return [];
        const rows = await prisma.review.findMany({ where: { id: { in: ids } }, select: reviewSelect });
        const byId = new Map(rows.map((row) => [row.id, row]));
        return ids.map((id) => byId.get(id)).filter((row): row is ReviewRow => row !== undefined);
      }
      return prisma.review.findMany({
        where: listWhere,
        select: reviewSelect,
        orderBy:
          sort === "newest"
            ? [{ createdAt: "desc" }, { id: "desc" }]
            : [{ likeCount: "desc" }, { createdAt: "desc" }, { id: "desc" }],
        take: pageSize,
        skip,
      });
    })(),
  ]);

  const decorated = await decorate(ownRow ? [ownRow, ...pageRows] : pageRows, viewerId);
  const ownReview = ownRow ? decorated[0] : null;
  return {
    ownReview,
    reviews: ownRow ? decorated.slice(1) : decorated,
    listTotal,
    total: listTotal + (ownRow ? 1 : 0),
  };
}

/** Community score from every list rating of the title (not just reviewers). */
export async function getRatingSummary(mediaType: MediaType, showId: string): Promise<RatingSummary> {
  const groups = await getPrisma().userlist.groupBy({
    by: ["showRating"],
    where: { mediaType, showId, showRating: { not: null } },
    _count: true,
  });
  return summarizeRatings(groups.map((group) => ({ rating: group.showRating, count: group._count })));
}

/** A member's reviews, newest first, for their My List page. */
export async function getUserReviews(userId: string, viewerId: string | null): Promise<ReviewView[]> {
  const rows = await getPrisma().review.findMany({
    where: { userId, deletedAt: null },
    select: reviewSelect,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 200,
  });
  return decorate(rows, viewerId);
}
