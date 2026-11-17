"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import { getPrisma } from "./db/prisma";
import {
  getAuthenticatedDatabaseUser,
  getUserProfileIdentifier,
  SuspendedUserError,
} from "@/lib/auth";
import {
  FORUM_BODY_MAX_LENGTH,
  FORUM_MAX_REPLY_DEPTH,
  FORUM_REPLY_MAX_LENGTH,
  FORUM_REPORT_REASONS,
  FORUM_TITLE_MAX_LENGTH,
  getVoteTransition,
  normalizeForumText,
  type ForumActionResult,
} from "@/lib/forum";
import { getShowById } from "@/lib/getMovies";
import { isAllowedImageUrl } from "@/lib/image-hosts";
import { normalizeProgress, WATCH_STATUSES, type WatchStatus } from "@/lib/watchlist";
import { countRegularEpisodes } from "@/lib/episodes";
import { getTitleSnapshot } from "@/lib/title-cache";
import { normalizeReviewBody, REVIEW_MAX_LENGTH, REVIEW_MIN_LENGTH, REVIEW_SORTS, REVIEWS_PAGE_SIZE } from "@/lib/reviews";
import { getTitleReviews, type ReviewView } from "@/lib/review-data";
import { getClientIp } from "@/lib/request-ip";
import { logger } from "@/lib/logger";
import { isAdmin } from "@/lib/env";
import { consumeRateLimit, RateLimitError, rateLimits } from "@/lib/rate-limit";

const listActionSchema = z.object({
  mediaType: z.enum(["movie", "tv"]),
  showId: z.string().regex(/^\d+$/).max(12),
});

const optionalInt = (max: number) =>
  z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? null : value),
    z.coerce.number().int().min(0).max(max).nullable(),
  );

const saveEntrySchema = listActionSchema.extend({
  status: z.enum(WATCH_STATUSES),
  showRating: optionalInt(10).refine((value) => value === null || value >= 1, "Rating must be between 1 and 10."),
  episodesWatched: optionalInt(100_000),
});

export type WatchlistActionResult =
  | {
      ok: true;
      status?: string;
      episodesWatched?: number | null;
      isPrivate?: boolean;
      /** State before the change, so the client can offer Undo. */
      previous?: { status: string; episodesWatched: number | null };
    }
  | { ok: false; message: string };

const postIdSchema = z.string().uuid();
const commentIdSchema = z.string().min(1).max(32);

function getFormString(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function validateImageUrl(value: string) {
  if (!value || value === "undefined") return undefined;

  const url = z.string().url().max(2048).parse(value);
  if (isAllowedImageUrl(url)) return url;

  throw new z.ZodError([{ code: "custom", path: ["imageUrl"], message: "That image host is not allowed." }]);
}

function forumFailure(error: unknown, fallback: string): ForumActionResult {
  if (error instanceof z.ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of error.issues) {
      const field = issue.path[0];
      if (typeof field === "string" && !fieldErrors[field]) fieldErrors[field] = issue.message;
    }
    return { ok: false, message: "Please check the highlighted fields.", fieldErrors };
  }
  if (error instanceof RateLimitError) {
    return { ok: false, message: `You're doing that too quickly. Try again in ${error.retryAfter} seconds.` };
  }
  if (error instanceof SuspendedUserError) {
    return { ok: false, message: error.message };
  }
  logger.error("forum_action_failed", error, { fallback });
  return { ok: false, message: fallback };
}

const forumTitleSchema = z.object({
  mediaType: z.enum(["movie", "tv"]),
  id: z.coerce.number().int().positive().max(9_999_999_999),
  title: z.string().trim().min(1).max(200),
  posterPath: z.string().trim().max(500).optional().or(z.literal("")),
});

function getLinkedTitle(formData: FormData) {
  const mediaType = getFormString(formData, "linkedMediaType");
  const id = getFormString(formData, "linkedMediaId");
  const title = getFormString(formData, "linkedMediaTitle");
  const posterPath = getFormString(formData, "linkedMediaPoster");
  if (!mediaType && !id && !title && !posterPath) return null;

  return forumTitleSchema.parse({ mediaType, id, title, posterPath });
}

function watchlistFailure(error: unknown, event: string, userId?: string): WatchlistActionResult {
  if (error instanceof z.ZodError) return { ok: false, message: error.issues[0]?.message || "Invalid input." };
  if (error instanceof RateLimitError) {
    return { ok: false, message: `You're doing that too quickly. Try again in ${error.retryAfter} seconds.` };
  }
  if (error instanceof Error && error.message === "User not authenticated") {
    return { ok: false, message: "Please sign in to manage your list." };
  }
  logger.error(event, error, { userId });
  return { ok: false, message: "Something went wrong. Please try again." };
}

// Title pages render per-viewer (they read the session) so only list pages need revalidating.
function revalidateWatchlist(clerkUser: { id: string; username?: string | null }) {
  revalidatePath(`/my-list/${getUserProfileIdentifier(clerkUser)}`);
  revalidatePath(`/my-list/${encodeURIComponent(clerkUser.id)}`);
  revalidatePath("/up-next");
}

/** Adds or updates a title on the signed-in user's list (status, optional rating, progress). */
export async function saveWatchlistEntry(formData: FormData): Promise<WatchlistActionResult> {
  let userId: string | undefined;
  try {
    // Suspension only restricts community features, not a user's own list.
    const { clerkUser, databaseUser } = await getAuthenticatedDatabaseUser({ allowSuspended: true });
    userId = databaseUser.id;
    await consumeRateLimit(rateLimits.watchlist, databaseUser.id);
    const payload = saveEntrySchema.parse({
      mediaType: getFormString(formData, "mediaType"),
      showId: getFormString(formData, "showId"),
      status: getFormString(formData, "status") || "PLAN_TO_WATCH",
      showRating: getFormString(formData, "showRating"),
      episodesWatched: getFormString(formData, "episodesWatched"),
    });

    // Snapshot title data from TMDB on the server (never trust client copies).
    const details = await getShowById(payload.mediaType, payload.showId);
    const releaseDate = details.release_date || details.first_air_date;
    const totalEpisodes = payload.mediaType === "tv" ? details.number_of_episodes ?? null : null;
    const progress = normalizeProgress({
      status: payload.status,
      episodesWatched: payload.mediaType === "tv" ? payload.episodesWatched : null,
      totalEpisodes,
    });

    const key = { userId: databaseUser.id, mediaType: payload.mediaType, showId: payload.showId };
    const existing = await getPrisma().userlist.findUnique({
      where: { userId_mediaType_showId: key },
      select: { completedAt: true },
    });
    const completedAt = progress.status === "COMPLETED" ? existing?.completedAt ?? new Date() : null;
    const data = {
      title: details.title || details.name || null,
      posterPath: details.poster_path || null,
      releaseYear: releaseDate ? Number.parseInt(releaseDate.slice(0, 4), 10) || null : null,
      totalEpisodes,
      status: progress.status,
      showRating: payload.showRating,
      episodesWatched: progress.episodesWatched,
      completedAt,
    };

    await getPrisma().userlist.upsert({
      where: { userId_mediaType_showId: key },
      create: { ...key, ...data },
      update: data,
    });

    revalidateWatchlist(clerkUser);
    return { ok: true, status: progress.status, episodesWatched: progress.episodesWatched };
  } catch (error) {
    return watchlistFailure(error, "watchlist_save_failed", userId);
  }
}

/** Freshest known episode count for a show (TMDB via the shared cache). */
async function getFreshEpisodeTotal(showId: string): Promise<number | null> {
  try {
    const snapshot = await getTitleSnapshot("tv", showId);
    if (snapshot?.kind !== "tv") return null;
    return countRegularEpisodes(snapshot.seasons) || snapshot.totalEpisodes;
  } catch (error) {
    logger.warn("episode_total_refresh_failed", { showId, error: String(error) });
    return null;
  }
}

/**
 * Marks the next episode as watched (TV only). Uses the show's current episode
 * count, so a finished show that gets a new season moves back to Watching
 * instead of being capped at the old total.
 */
export async function incrementEpisodeProgress(formData: FormData): Promise<WatchlistActionResult> {
  let userId: string | undefined;
  try {
    const { clerkUser, databaseUser } = await getAuthenticatedDatabaseUser({ allowSuspended: true });
    userId = databaseUser.id;
    await consumeRateLimit(rateLimits.watchlist, databaseUser.id);
    const payload = listActionSchema.parse({
      mediaType: getFormString(formData, "mediaType"),
      showId: getFormString(formData, "showId"),
    });
    if (payload.mediaType !== "tv") return { ok: false, message: "Only TV shows have episodes." };

    const key = { userId: databaseUser.id, mediaType: payload.mediaType, showId: payload.showId };
    const entry = await getPrisma().userlist.findUnique({ where: { userId_mediaType_showId: key } });
    if (!entry) return { ok: false, message: "Add this show to your list first." };

    const totalEpisodes = (await getFreshEpisodeTotal(payload.showId)) ?? entry.totalEpisodes;
    const watched = entry.episodesWatched ?? 0;
    if (totalEpisodes !== null && watched >= totalEpisodes) {
      return { ok: false, message: "You've already watched every episode." };
    }

    // Logging an episode means you're watching it, whatever the old status was.
    const progress = normalizeProgress({ status: "WATCHING", episodesWatched: watched + 1, totalEpisodes });
    await getPrisma().userlist.update({
      where: { userId_mediaType_showId: key },
      data: {
        status: progress.status,
        episodesWatched: progress.episodesWatched,
        totalEpisodes,
        completedAt: progress.status === "COMPLETED" ? entry.completedAt ?? new Date() : null,
      },
    });

    revalidateWatchlist(clerkUser);
    return {
      ok: true,
      status: progress.status,
      episodesWatched: progress.episodesWatched,
      previous: { status: entry.status, episodesWatched: entry.episodesWatched },
    };
  } catch (error) {
    return watchlistFailure(error, "watchlist_progress_failed", userId);
  }
}

const restoreProgressSchema = listActionSchema.extend({
  status: z.enum(WATCH_STATUSES),
  episodesWatched: optionalInt(100_000),
});

/** Undo for incrementEpisodeProgress: puts back the previous status and count. */
export async function restoreEpisodeProgress(formData: FormData): Promise<WatchlistActionResult> {
  let userId: string | undefined;
  try {
    const { clerkUser, databaseUser } = await getAuthenticatedDatabaseUser({ allowSuspended: true });
    userId = databaseUser.id;
    await consumeRateLimit(rateLimits.watchlist, databaseUser.id);
    const payload = restoreProgressSchema.parse({
      mediaType: getFormString(formData, "mediaType"),
      showId: getFormString(formData, "showId"),
      status: getFormString(formData, "status"),
      episodesWatched: getFormString(formData, "episodesWatched"),
    });

    const key = { userId: databaseUser.id, mediaType: payload.mediaType, showId: payload.showId };
    const entry = await getPrisma().userlist.findUnique({ where: { userId_mediaType_showId: key }, select: { completedAt: true } });
    if (!entry) return { ok: false, message: "This title is no longer on your list." };

    await getPrisma().userlist.update({
      where: { userId_mediaType_showId: key },
      data: {
        status: payload.status,
        episodesWatched: payload.episodesWatched,
        completedAt: payload.status === "COMPLETED" ? entry.completedAt ?? new Date() : null,
      },
    });

    revalidateWatchlist(clerkUser);
    return { ok: true, status: payload.status, episodesWatched: payload.episodesWatched };
  } catch (error) {
    return watchlistFailure(error, "watchlist_restore_failed", userId);
  }
}

export async function removeFromWatchlist(formData: FormData): Promise<WatchlistActionResult> {
  let userId: string | undefined;
  try {
    const { clerkUser, databaseUser } = await getAuthenticatedDatabaseUser({ allowSuspended: true });
    userId = databaseUser.id;
    await consumeRateLimit(rateLimits.watchlist, databaseUser.id);
    const payload = listActionSchema.parse({
      mediaType: getFormString(formData, "mediaType"),
      showId: getFormString(formData, "showId"),
    });

    await getPrisma().userlist.deleteMany({
      where: { userId: databaseUser.id, mediaType: payload.mediaType, showId: payload.showId },
    });

    revalidateWatchlist(clerkUser);
    return { ok: true };
  } catch (error) {
    return watchlistFailure(error, "watchlist_delete_failed", userId);
  }
}

export async function setListPrivacy(formData: FormData): Promise<WatchlistActionResult> {
  let userId: string | undefined;
  try {
    const { clerkUser, databaseUser } = await getAuthenticatedDatabaseUser({ allowSuspended: true });
    userId = databaseUser.id;
    await consumeRateLimit(rateLimits.watchlist, databaseUser.id);
    const isPrivate = z.enum(["true", "false"]).parse(getFormString(formData, "isPrivate")) === "true";
    await getPrisma().user.update({ where: { id: databaseUser.id }, data: { listIsPrivate: isPrivate } });
    revalidatePath(`/my-list/${getUserProfileIdentifier(clerkUser)}`);
    revalidatePath(`/my-list/${encodeURIComponent(clerkUser.id)}`);
    return { ok: true, isPrivate };
  } catch (error) {
    return watchlistFailure(error, "watchlist_privacy_failed", userId);
  }
}

// ---------------------------------------------------------------------------
// Reviews

export type ReviewActionResult =
  | { ok: true; reviewId?: string; liked?: boolean; likeCount?: number }
  | { ok: false; message: string; fieldErrors?: Record<string, string> };

const reviewIdSchema = z.string().min(1).max(32);

const reviewSchema = listActionSchema.extend({
  body: z
    .string()
    .transform(normalizeReviewBody)
    .pipe(
      z
        .string()
        .min(REVIEW_MIN_LENGTH, `Write at least ${REVIEW_MIN_LENGTH} characters.`)
        .max(REVIEW_MAX_LENGTH, `Keep it under ${REVIEW_MAX_LENGTH.toLocaleString()} characters.`),
    ),
  rating: z.coerce.number().int().min(1, "Choose a rating from 1 to 10.").max(10, "Choose a rating from 1 to 10."),
  containsSpoilers: z.enum(["true", "false"]).transform((value) => value === "true"),
});

class ReviewError extends Error {}

function reviewFailure(error: unknown, fallback: string): ReviewActionResult {
  if (error instanceof ReviewError) return { ok: false, message: error.message };
  if (error instanceof Error && error.message === "User not authenticated") {
    return { ok: false, message: "Please sign in to continue." };
  }
  return forumFailure(error, fallback) as ReviewActionResult;
}

/**
 * Writes or updates the viewer's review of a title. The star rating is the
 * one on their list, so it is saved there; a title not yet on the list is
 * added as Completed (you reviewed it, so you watched it).
 */
export async function saveReview(formData: FormData): Promise<ReviewActionResult> {
  try {
    const { clerkUser, databaseUser } = await getAuthenticatedDatabaseUser();
    await consumeRateLimit(rateLimits.review, databaseUser.id);
    const payload = reviewSchema.parse({
      mediaType: getFormString(formData, "mediaType"),
      showId: getFormString(formData, "showId"),
      body: getFormString(formData, "body"),
      rating: getFormString(formData, "rating"),
      containsSpoilers: getFormString(formData, "containsSpoilers") || "false",
    });

    const details = await getShowById(payload.mediaType, payload.showId);
    const title = details.title || details.name || null;
    const posterPath = details.poster_path || null;
    const releaseDate = details.release_date || details.first_air_date;
    const totalEpisodes = payload.mediaType === "tv" ? details.number_of_episodes ?? null : null;
    const key = { userId: databaseUser.id, mediaType: payload.mediaType, showId: payload.showId };
    const now = new Date();

    const reviewId = await getPrisma().$transaction(async (tx) => {
      const entry = await tx.userlist.findUnique({ where: { userId_mediaType_showId: key }, select: { id: true } });
      if (entry) {
        await tx.userlist.update({ where: { userId_mediaType_showId: key }, data: { showRating: payload.rating } });
      } else {
        const progress = normalizeProgress({ status: "COMPLETED", episodesWatched: null, totalEpisodes });
        await tx.userlist.create({
          data: {
            ...key,
            status: progress.status,
            episodesWatched: payload.mediaType === "tv" ? progress.episodesWatched : null,
            showRating: payload.rating,
            title,
            posterPath,
            releaseYear: releaseDate ? Number.parseInt(releaseDate.slice(0, 4), 10) || null : null,
            totalEpisodes,
            completedAt: now,
          },
        });
      }

      const existing = await tx.review.findUnique({
        where: { userId_mediaType_showId: key },
        select: { id: true, deletedAt: true },
      });
      if (!existing) {
        const created = await tx.review.create({
          data: { ...key, body: payload.body, containsSpoilers: payload.containsSpoilers, title, posterPath },
          select: { id: true },
        });
        return created.id;
      }
      if (existing.deletedAt) {
        // Rewriting a deleted review starts fresh: new date, no old likes.
        await tx.reviewLike.deleteMany({ where: { reviewId: existing.id } });
      }
      await tx.review.update({
        where: { id: existing.id },
        data: {
          body: payload.body,
          containsSpoilers: payload.containsSpoilers,
          title,
          posterPath,
          ...(existing.deletedAt
            ? { deletedAt: null, editedAt: null, createdAt: now, likeCount: 0 }
            : { editedAt: now }),
        },
      });
      return existing.id;
    });

    revalidateWatchlist(clerkUser);
    return { ok: true, reviewId };
  } catch (error) {
    return reviewFailure(error, "We couldn't save your review.");
  }
}

export async function deleteReview(formData: FormData): Promise<ReviewActionResult> {
  try {
    const { clerkUser, databaseUser } = await getAuthenticatedDatabaseUser({ allowSuspended: true });
    await consumeRateLimit(rateLimits.review, databaseUser.id);
    const reviewId = reviewIdSchema.parse(getFormString(formData, "reviewId"));
    const review = await getPrisma().review.findUnique({ where: { id: reviewId }, select: { userId: true, deletedAt: true } });
    if (!review || review.deletedAt || review.userId !== databaseUser.id) {
      return { ok: false, message: "You can't delete this review." };
    }
    // Soft delete keeps reports intact; the rating stays on the list.
    await getPrisma().review.update({ where: { id: reviewId }, data: { deletedAt: new Date() } });
    revalidateWatchlist(clerkUser);
    return { ok: true, reviewId };
  } catch (error) {
    return reviewFailure(error, "We couldn't delete your review.");
  }
}

/** Like or unlike someone else's review. */
export async function toggleReviewLike(formData: FormData): Promise<ReviewActionResult> {
  try {
    const { databaseUser } = await getAuthenticatedDatabaseUser();
    await consumeRateLimit(rateLimits.vote, databaseUser.id);
    const reviewId = reviewIdSchema.parse(getFormString(formData, "reviewId"));

    const result = await getPrisma().$transaction(async (tx) => {
      const review = await tx.review.findUnique({ where: { id: reviewId }, select: { userId: true, deletedAt: true } });
      if (!review || review.deletedAt) throw new ReviewError("This review is no longer available.");
      if (review.userId === databaseUser.id) throw new ReviewError("You can't like your own review.");

      const removed = await tx.reviewLike.deleteMany({ where: { userId: databaseUser.id, reviewId } });
      const liked = removed.count === 0;
      if (liked) await tx.reviewLike.create({ data: { userId: databaseUser.id, reviewId } });
      const updated = await tx.review.update({
        where: { id: reviewId },
        data: { likeCount: { increment: liked ? 1 : -removed.count } },
        select: { likeCount: true },
      });
      return { liked, likeCount: Math.max(0, updated.likeCount) };
    });

    return { ok: true, reviewId, ...result };
  } catch (error) {
    return reviewFailure(error, "We couldn't update your like.");
  }
}

export type LoadReviewsResult =
  | { ok: true; reviews: ReviewView[]; hasMore: boolean }
  | { ok: false; message: string };

const loadReviewsSchema = listActionSchema.extend({
  sort: z.enum(REVIEW_SORTS),
  page: z.coerce.number().int().min(1).max(500),
});

/** Next page of a title's reviews for the infinite list (signed-out allowed). */
export async function loadMoreReviews(formData: FormData): Promise<LoadReviewsResult> {
  try {
    const { userId } = await auth();
    await consumeRateLimit(rateLimits.forumRead, userId ?? getClientIp(await headers()));
    const payload = loadReviewsSchema.parse({
      mediaType: getFormString(formData, "mediaType"),
      showId: getFormString(formData, "showId"),
      sort: getFormString(formData, "sort"),
      page: getFormString(formData, "page"),
    });
    const result = await getTitleReviews({ ...payload, pageSize: REVIEWS_PAGE_SIZE, viewerId: userId ?? null });
    return {
      ok: true,
      reviews: result.reviews,
      hasMore: payload.page * REVIEWS_PAGE_SIZE < result.listTotal,
    };
  } catch (error) {
    if (error instanceof RateLimitError) {
      return { ok: false, message: `Slow down a little. Try again in ${error.retryAfter} seconds.` };
    }
    logger.error("reviews_load_more_failed", error);
    return { ok: false, message: "Couldn't load more reviews." };
  }
}

export async function createForumPost(formData: FormData): Promise<ForumActionResult> {
  try {
    const { databaseUser } = await getAuthenticatedDatabaseUser();
    await consumeRateLimit(rateLimits.post, databaseUser.id);
    const title = z.string().trim().min(3).max(FORUM_TITLE_MAX_LENGTH).parse(getFormString(formData, "title"));
    const bodyText = z.string().trim().min(1).max(FORUM_BODY_MAX_LENGTH).parse(getFormString(formData, "bodyText"));
    const imageUrl = validateImageUrl(getFormString(formData, "imageUrl"));
    const linkedTitle = getLinkedTitle(formData);
    const post = await getPrisma().post.create({
      data: {
        title,
        bodyText: normalizeForumText(bodyText),
        imageString: imageUrl,
        linkedMediaType: linkedTitle?.mediaType,
        linkedMediaId: linkedTitle?.id,
        linkedMediaTitle: linkedTitle?.title,
        linkedMediaPoster: linkedTitle?.posterPath || null,
        userId: databaseUser.id,
      },
      select: { id: true },
    });
    revalidatePath("/forums");
    return { ok: true, postId: post.id };
  } catch (error) {
    return forumFailure(error, "We couldn't create the discussion.");
  }
}

export async function editForumPost(formData: FormData): Promise<ForumActionResult> {
  try {
    const { databaseUser } = await getAuthenticatedDatabaseUser();
    await consumeRateLimit(rateLimits.post, databaseUser.id);
    const postId = postIdSchema.parse(getFormString(formData, "postId"));
    const title = z.string().trim().min(3).max(FORUM_TITLE_MAX_LENGTH).parse(getFormString(formData, "title"));
    const bodyText = z.string().trim().min(1).max(FORUM_BODY_MAX_LENGTH).parse(getFormString(formData, "bodyText"));
    const imageUrl = validateImageUrl(getFormString(formData, "imageUrl"));
    const post = await getPrisma().post.findUnique({ where: { id: postId }, select: { userId: true, deletedAt: true } });
    if (!post || post.userId !== databaseUser.id || post.deletedAt) return { ok: false, message: "You cannot edit this discussion." };

    await getPrisma().post.update({
      where: { id: postId },
      data: { title, bodyText: normalizeForumText(bodyText), imageString: imageUrl || null, editedAt: new Date(), lastActivityAt: new Date() },
    });
    revalidatePath("/forums");
    revalidatePath(`/forums/${postId}`);
    return { ok: true, postId };
  } catch (error) {
    return forumFailure(error, "We couldn't update the discussion.");
  }
}

export async function deleteForumPost(formData: FormData): Promise<ForumActionResult> {
  try {
    const { databaseUser } = await getAuthenticatedDatabaseUser();
    await consumeRateLimit(rateLimits.post, databaseUser.id);
    const postId = postIdSchema.parse(getFormString(formData, "postId"));
    const post = await getPrisma().post.findUnique({ where: { id: postId }, select: { userId: true, deletedAt: true } });
    if (!post || post.userId !== databaseUser.id || post.deletedAt) return { ok: false, message: "You cannot delete this discussion." };

    await getPrisma().post.update({ where: { id: postId }, data: { deletedAt: new Date() } });
    revalidatePath("/forums");
    revalidatePath(`/forums/${postId}`);
    return { ok: true, postId };
  } catch (error) {
    return forumFailure(error, "We couldn't delete the discussion.");
  }
}

export async function createForumReply(formData: FormData): Promise<ForumActionResult> {
  try {
    const { databaseUser } = await getAuthenticatedDatabaseUser();
    await consumeRateLimit(rateLimits.reply, databaseUser.id);
    const postId = postIdSchema.parse(getFormString(formData, "postId"));
    const text = z.string().trim().min(1).max(FORUM_REPLY_MAX_LENGTH).parse(getFormString(formData, "text"));
    const parentIdValue = getFormString(formData, "parentId");
    const parentId = parentIdValue ? commentIdSchema.parse(parentIdValue) : null;
    const post = await getPrisma().post.findUnique({ where: { id: postId }, select: { id: true, deletedAt: true } });
    if (!post || post.deletedAt) return { ok: false, message: "This discussion is no longer available." };

    let depth = 0;
    if (parentId) {
      const parent = await getPrisma().comment.findUnique({ where: { id: parentId }, select: { postId: true, depth: true, deletedAt: true } });
      if (!parent || parent.postId !== postId || parent.deletedAt) return { ok: false, message: "That reply is no longer available." };
      depth = parent.depth + 1;
      if (depth > FORUM_MAX_REPLY_DEPTH) return { ok: false, message: "Replies can only be nested three levels deep." };
    }

    const comment = await getPrisma().$transaction(async (tx) => {
      const created = await tx.comment.create({
        data: { text: normalizeForumText(text), userId: databaseUser.id, postId, parentId, depth },
        select: { id: true },
      });
      await tx.post.update({ where: { id: postId }, data: { lastActivityAt: new Date() } });
      return created;
    });
    revalidatePath(`/forums/${postId}`);
    revalidatePath("/forums");
    return { ok: true, commentId: comment.id, postId };
  } catch (error) {
    return forumFailure(error, "We couldn't post that reply.");
  }
}

export async function editForumReply(formData: FormData): Promise<ForumActionResult> {
  try {
    const { databaseUser } = await getAuthenticatedDatabaseUser();
    await consumeRateLimit(rateLimits.reply, databaseUser.id);
    const commentId = commentIdSchema.parse(getFormString(formData, "commentId"));
    const text = z.string().trim().min(1).max(FORUM_REPLY_MAX_LENGTH).parse(getFormString(formData, "text"));
    const comment = await getPrisma().comment.findUnique({ where: { id: commentId }, select: { userId: true, postId: true, deletedAt: true } });
    if (!comment || comment.userId !== databaseUser.id || comment.deletedAt || !comment.postId) return { ok: false, message: "You cannot edit this reply." };

    await getPrisma().comment.update({ where: { id: commentId }, data: { text: normalizeForumText(text), editedAt: new Date() } });
    revalidatePath(`/forums/${comment.postId}`);
    return { ok: true, commentId };
  } catch (error) {
    return forumFailure(error, "We couldn't update that reply.");
  }
}

export async function deleteForumReply(formData: FormData): Promise<ForumActionResult> {
  try {
    const { databaseUser } = await getAuthenticatedDatabaseUser();
    await consumeRateLimit(rateLimits.reply, databaseUser.id);
    const commentId = commentIdSchema.parse(getFormString(formData, "commentId"));
    const comment = await getPrisma().comment.findUnique({ where: { id: commentId }, select: { userId: true, postId: true, deletedAt: true } });
    if (!comment || comment.userId !== databaseUser.id || comment.deletedAt || !comment.postId) return { ok: false, message: "You cannot delete this reply." };

    await getPrisma().comment.update({ where: { id: commentId }, data: { deletedAt: new Date() } });
    revalidatePath(`/forums/${comment.postId}`);
    return { ok: true, commentId };
  } catch (error) {
    return forumFailure(error, "We couldn't delete that reply.");
  }
}

async function voteOnContent(formData: FormData, kind: "post" | "comment"): Promise<ForumActionResult> {
  try {
    const { databaseUser } = await getAuthenticatedDatabaseUser();
    await consumeRateLimit(rateLimits.vote, databaseUser.id);
    const value = z.coerce.number().int().min(-1).max(1).parse(getFormString(formData, "value"));
    if (kind === "post") {
      const postId = postIdSchema.parse(getFormString(formData, "postId"));
      const score = await getPrisma().$transaction(async (tx) => {
        const post = await tx.post.findUnique({ where: { id: postId }, select: { id: true, score: true, deletedAt: true } });
        if (!post || post.deletedAt) throw new Error("This discussion is no longer available.");
        const existing = await tx.postVote.findUnique({ where: { userId_postId: { userId: databaseUser.id, postId } }, select: { value: true } });
        const { next: nextValue, delta } = getVoteTransition(existing?.value, value);
        if (nextValue === 0) await tx.postVote.deleteMany({ where: { userId: databaseUser.id, postId } });
        else await tx.postVote.upsert({ where: { userId_postId: { userId: databaseUser.id, postId } }, create: { userId: databaseUser.id, postId, value: nextValue }, update: { value: nextValue } });
        const updated = await tx.post.update({ where: { id: postId }, data: { score: { increment: delta } }, select: { score: true } });
        return updated.score;
      });
      revalidatePath("/forums");
      revalidatePath(`/forums/${postId}`);
      return { ok: true, score, postId };
    }

    const commentId = commentIdSchema.parse(getFormString(formData, "commentId"));
    const score = await getPrisma().$transaction(async (tx) => {
      const comment = await tx.comment.findUnique({ where: { id: commentId }, select: { score: true, postId: true, deletedAt: true } });
      if (!comment || comment.deletedAt || !comment.postId) throw new Error("This reply is no longer available.");
      const existing = await tx.commentVote.findUnique({ where: { userId_commentId: { userId: databaseUser.id, commentId } }, select: { value: true } });
      const { next: nextValue, delta } = getVoteTransition(existing?.value, value);
      if (nextValue === 0) await tx.commentVote.deleteMany({ where: { userId: databaseUser.id, commentId } });
      else await tx.commentVote.upsert({ where: { userId_commentId: { userId: databaseUser.id, commentId } }, create: { userId: databaseUser.id, commentId, value: nextValue }, update: { value: nextValue } });
      const updated = await tx.comment.update({ where: { id: commentId }, data: { score: { increment: delta } }, select: { score: true } });
      return { score: updated.score, postId: comment.postId };
    });
    revalidatePath(`/forums/${score.postId}`);
    return { ok: true, score: score.score, commentId };
  } catch (error) {
    return forumFailure(error, "We couldn't update your vote.");
  }
}

export async function votePost(formData: FormData) {
  return voteOnContent(formData, "post");
}

export async function voteComment(formData: FormData) {
  return voteOnContent(formData, "comment");
}

export async function reportForumContent(formData: FormData): Promise<ForumActionResult> {
  try {
    const { databaseUser } = await getAuthenticatedDatabaseUser();
    await consumeRateLimit(rateLimits.report, databaseUser.id);
    const target = z.enum(["post", "comment", "review"]).parse(getFormString(formData, "target"));
    const targetId = target === "post"
      ? postIdSchema.parse(getFormString(formData, "targetId"))
      : target === "review"
        ? reviewIdSchema.parse(getFormString(formData, "targetId"))
        : commentIdSchema.parse(getFormString(formData, "targetId"));
    const reason = z.enum(FORUM_REPORT_REASONS).parse(getFormString(formData, "reason"));
    const details = z.string().trim().max(500).parse(getFormString(formData, "details"));

    if (target === "post") {
      const post = await getPrisma().post.findUnique({ where: { id: targetId }, select: { id: true, userId: true, deletedAt: true } });
      if (!post || post.deletedAt) return { ok: false, message: "This discussion is no longer available." };
      if (post.userId === databaseUser.id) return { ok: false, message: "You cannot report your own discussion." };
      await getPrisma().moderationReport.upsert({
        where: { reporterId_postId: { reporterId: databaseUser.id, postId: targetId } },
        create: { reporterId: databaseUser.id, postId: targetId, reason, details: details || null },
        update: { reason, details: details || null, status: "OPEN", resolvedAt: null },
      });
    } else if (target === "review") {
      const review = await getPrisma().review.findUnique({ where: { id: targetId }, select: { userId: true, deletedAt: true } });
      if (!review || review.deletedAt) return { ok: false, message: "This review is no longer available." };
      if (review.userId === databaseUser.id) return { ok: false, message: "You cannot report your own review." };
      await getPrisma().moderationReport.upsert({
        where: { reporterId_reviewId: { reporterId: databaseUser.id, reviewId: targetId } },
        create: { reporterId: databaseUser.id, reviewId: targetId, reason, details: details || null },
        update: { reason, details: details || null, status: "OPEN", resolvedAt: null },
      });
    } else {
      const comment = await getPrisma().comment.findUnique({ where: { id: targetId }, select: { id: true, userId: true, deletedAt: true } });
      if (!comment || comment.deletedAt) return { ok: false, message: "This reply is no longer available." };
      if (comment.userId === databaseUser.id) return { ok: false, message: "You cannot report your own reply." };
      await getPrisma().moderationReport.upsert({
        where: { reporterId_commentId: { reporterId: databaseUser.id, commentId: targetId } },
        create: { reporterId: databaseUser.id, commentId: targetId, reason, details: details || null },
        update: { reason, details: details || null, status: "OPEN", resolvedAt: null },
      });
    }

    logger.warn("forum_content_reported", { reporterId: databaseUser.id, target, targetId, reason });
    return { ok: true };
  } catch (error) {
    return forumFailure(error, "We couldn't submit that report.");
  }
}

const moderationSchema = z.object({
  reportId: z.string().cuid(),
  action: z.enum(["RESOLVE", "DISMISS", "REMOVE_CONTENT", "SUSPEND_AUTHOR", "UNSUSPEND_AUTHOR"]),
});

class ModerationError extends Error {}

/**
 * Admin moderation. Besides closing a report, an admin can remove the reported
 * post/reply (soft delete) or suspend/unsuspend its author. Acting on content
 * resolves every open report about that same content.
 */
export async function resolveModerationReport(formData: FormData): Promise<ForumActionResult> {
  try {
    const { databaseUser } = await getAuthenticatedDatabaseUser();
    if (!isAdmin(databaseUser.id)) return { ok: false, message: "Administrator access is required." };
    await consumeRateLimit(rateLimits.moderation, databaseUser.id);
    const { reportId, action } = moderationSchema.parse({
      reportId: getFormString(formData, "reportId"),
      action: getFormString(formData, "action"),
    });

    const prisma = getPrisma();
    const report = await prisma.moderationReport.findUnique({
      where: { id: reportId },
      select: {
        postId: true,
        commentId: true,
        reviewId: true,
        post: { select: { userId: true } },
        comment: { select: { userId: true, postId: true } },
        review: { select: { userId: true } },
      },
    });
    if (!report) return { ok: false, message: "That report no longer exists." };

    const now = new Date();
    const authorId = report.post?.userId ?? report.comment?.userId ?? report.review?.userId ?? null;
    const contentWhere = report.postId
      ? { postId: report.postId }
      : report.reviewId
        ? { reviewId: report.reviewId }
        : { commentId: report.commentId };

    await prisma.$transaction(async (tx) => {
      if (action === "DISMISS" || action === "RESOLVE") {
        await tx.moderationReport.update({
          where: { id: reportId },
          data: { status: action === "DISMISS" ? "DISMISSED" : "RESOLVED", resolvedAt: now },
        });
        return;
      }
      if (action === "REMOVE_CONTENT") {
        if (report.postId) await tx.post.update({ where: { id: report.postId }, data: { deletedAt: now } });
        if (report.commentId) await tx.comment.update({ where: { id: report.commentId }, data: { deletedAt: now } });
        if (report.reviewId) await tx.review.update({ where: { id: report.reviewId }, data: { deletedAt: now } });
      } else {
        if (!authorId) throw new ModerationError("This content has no author account to update.");
        if (isAdmin(authorId)) throw new ModerationError("Administrators cannot be suspended here.");
        await tx.user.update({
          where: { id: authorId },
          data: { suspendedAt: action === "SUSPEND_AUTHOR" ? now : null },
        });
      }
      await tx.moderationReport.updateMany({
        where: { ...contentWhere, status: "OPEN" },
        data: { status: "RESOLVED", resolvedAt: now },
      });
    });

    revalidatePath("/admin/moderation");
    revalidatePath("/forums");
    const threadId = report.postId ?? report.comment?.postId;
    if (threadId) revalidatePath(`/forums/${threadId}`);
    logger.info("moderation_action", { reportId, action, adminId: databaseUser.id, authorId });
    return { ok: true };
  } catch (error) {
    if (error instanceof ModerationError) return { ok: false, message: error.message };
    return forumFailure(error, "We couldn't update that report.");
  }
}
