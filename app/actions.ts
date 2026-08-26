"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getPrisma } from "./db/prisma";
import {
  getAuthenticatedDatabaseUser,
  getUserProfileIdentifier,
} from "@/lib/auth";
import {
  FORUM_BODY_MAX_LENGTH,
  FORUM_MAX_REPLY_DEPTH,
  FORUM_REPLY_MAX_LENGTH,
  FORUM_REPORT_REASONS,
  FORUM_TITLE_MAX_LENGTH,
  normalizeForumText,
  type ForumActionResult,
} from "@/lib/forum";
import { logger } from "@/lib/logger";
import { isAdmin } from "@/lib/env";
import { consumeRateLimit, RateLimitError, rateLimits } from "@/lib/rate-limit";

const listActionSchema = z.object({
  mediaType: z.enum(["movie", "tv"]),
  showId: z.string().regex(/^\d+$/).max(12),
});

const addToListSchema = listActionSchema.extend({
  showRating: z.coerce.number().int().min(1).max(10),
});

const postIdSchema = z.string().uuid();
const commentIdSchema = z.string().min(1).max(32);

const imageHosts = new Set([
  "utfs.io",
  "image.tmdb.org",
  "i.ibb.co",
  "links.papareact.com",
]);

function getFormString(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function isRedirectError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string" &&
    error.digest.startsWith("NEXT_REDIRECT")
  );
}

function validateImageUrl(value: string) {
  if (!value || value === "undefined") return undefined;

  const url = z.string().url().max(2048).parse(value);

  if (url.startsWith("https://") && imageHosts.has(new URL(url).hostname)) {
    return url;
  }

  throw new Error("Image host is not allowed");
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

export async function handleAddToListAction(formData: FormData): Promise<void> {
  const { clerkUser, databaseUser } = await getAuthenticatedDatabaseUser();

  try {
    await consumeRateLimit(rateLimits.watchlist, databaseUser.id);
    const payload = addToListSchema.parse({
      mediaType: getFormString(formData, "mediaType"),
      showId: getFormString(formData, "showId"),
      showRating: getFormString(formData, "showRating"),
    });

    await getPrisma().userlist.upsert({
      where: {
        userId_mediaType_showId: {
          userId: databaseUser.id,
          mediaType: payload.mediaType,
          showId: payload.showId,
        },
      },
      create: {
        userId: databaseUser.id,
        mediaType: payload.mediaType,
        showId: payload.showId,
        showRating: payload.showRating,
      },
      update: { showRating: payload.showRating },
    });

    revalidatePath(`/my-list/${getUserProfileIdentifier(clerkUser)}`);
  } catch (error) {
    if (isRedirectError(error)) throw error;
    logger.error("watchlist_add_failed", error, { userId: databaseUser.id });
    throw new Error("Failed to add to list");
  }
}

export async function handleDeleteFromListAction(formData: FormData): Promise<void> {
  const { clerkUser, databaseUser } = await getAuthenticatedDatabaseUser();

  try {
    await consumeRateLimit(rateLimits.watchlist, databaseUser.id);
    const payload = listActionSchema.parse({
      mediaType: getFormString(formData, "mediaType"),
      showId: getFormString(formData, "showId"),
    });

    await getPrisma().userlist.deleteMany({
      where: {
        userId: databaseUser.id,
        mediaType: payload.mediaType,
        showId: payload.showId,
      },
    });

    const profile = getUserProfileIdentifier(clerkUser);
    revalidatePath(`/my-list/${profile}`);
    redirect(`/my-list/${profile}`);
  } catch (error) {
    if (isRedirectError(error)) throw error;
    logger.error("watchlist_delete_failed", error, { userId: databaseUser.id });
    throw new Error("Failed to delete from list");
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
        const nextValue = existing?.value === value ? 0 : value;
        if (nextValue === 0) await tx.postVote.deleteMany({ where: { userId: databaseUser.id, postId } });
        else await tx.postVote.upsert({ where: { userId_postId: { userId: databaseUser.id, postId } }, create: { userId: databaseUser.id, postId, value: nextValue }, update: { value: nextValue } });
        const updated = await tx.post.update({ where: { id: postId }, data: { score: { increment: nextValue - (existing?.value || 0) } }, select: { score: true } });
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
      const nextValue = existing?.value === value ? 0 : value;
      if (nextValue === 0) await tx.commentVote.deleteMany({ where: { userId: databaseUser.id, commentId } });
      else await tx.commentVote.upsert({ where: { userId_commentId: { userId: databaseUser.id, commentId } }, create: { userId: databaseUser.id, commentId, value: nextValue }, update: { value: nextValue } });
      const updated = await tx.comment.update({ where: { id: commentId }, data: { score: { increment: nextValue - (existing?.value || 0) } }, select: { score: true } });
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
    const target = z.enum(["post", "comment"]).parse(getFormString(formData, "target"));
    const targetId = target === "post"
      ? postIdSchema.parse(getFormString(formData, "targetId"))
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

export async function resolveModerationReport(formData: FormData): Promise<ForumActionResult> {
  try {
    const { databaseUser } = await getAuthenticatedDatabaseUser();
    if (!isAdmin(databaseUser.id)) return { ok: false, message: "Administrator access is required." };
    const reportId = z.string().cuid().parse(getFormString(formData, "reportId"));
    const status = z.enum(["RESOLVED", "DISMISSED"]).parse(getFormString(formData, "status"));
    await getPrisma().moderationReport.update({ where: { id: reportId }, data: { status, resolvedAt: new Date() } });
    revalidatePath("/admin/moderation");
    logger.info("moderation_report_resolved", { reportId, status, adminId: databaseUser.id });
    return { ok: true };
  } catch (error) {
    return forumFailure(error, "We couldn't update that report.");
  }
}
