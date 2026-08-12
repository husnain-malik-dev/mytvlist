"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import prisma from "./db/prisma";
import {
  getAuthenticatedDatabaseUser,
  getUserProfileIdentifier,
} from "@/lib/auth";

const listActionSchema = z.object({
  mediaType: z.enum(["movie", "tv"]),
  showId: z.string().regex(/^\d+$/).max(12),
});

const addToListSchema = listActionSchema.extend({
  showRating: z.coerce.number().int().min(1).max(10),
});

const postIdSchema = z.string().uuid();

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

export async function handleAddToListAction(formData: FormData): Promise<void> {
  const { clerkUser, databaseUser } = await getAuthenticatedDatabaseUser();

  try {
    const payload = addToListSchema.parse({
      mediaType: getFormString(formData, "mediaType"),
      showId: getFormString(formData, "showId"),
      showRating: getFormString(formData, "showRating"),
    });

    await prisma.userlist.upsert({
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
    console.error("Error adding to list:", error);
    throw new Error("Failed to add to list");
  }
}

export async function handleDeleteFromListAction(formData: FormData): Promise<void> {
  const { clerkUser, databaseUser } = await getAuthenticatedDatabaseUser();

  try {
    const payload = listActionSchema.parse({
      mediaType: getFormString(formData, "mediaType"),
      showId: getFormString(formData, "showId"),
    });

    await prisma.userlist.deleteMany({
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
    console.error("Error deleting from list:", error);
    throw new Error("Failed to delete from list");
  }
}

export async function createPost(
  { jsonContent }: { jsonContent: string | null },
  formData: FormData,
): Promise<void> {
  const { databaseUser } = await getAuthenticatedDatabaseUser();

  try {
    const title = z.string().trim().min(1).max(200).parse(getFormString(formData, "title"));
    const imageUrl = validateImageUrl(getFormString(formData, "imageUrl"));

    if (jsonContent && jsonContent.length > 100_000) {
      throw new Error("Post content is too large");
    }

    if (jsonContent) {
      JSON.parse(jsonContent);
    }

    await prisma.post.create({
      data: {
        title,
        imageString: imageUrl,
        userId: databaseUser.id,
        textContent: jsonContent || undefined,
      },
    });

    redirect("/forums");
  } catch (error) {
    if (isRedirectError(error)) throw error;
    console.error("Error creating post:", error);
    throw new Error("Failed to create post");
  }
}

export async function addCommentAction(formData: FormData): Promise<void> {
  const { databaseUser } = await getAuthenticatedDatabaseUser();

  try {
    const text = z.string().trim().min(1).max(2_000).parse(getFormString(formData, "text"));
    const postId = postIdSchema.parse(getFormString(formData, "postId"));

    const postExists = await prisma.post.count({ where: { id: postId } });
    if (!postExists) {
      throw new Error("Post not found");
    }

    await prisma.comment.create({
      data: {
        text,
        userId: databaseUser.id,
        postId,
      },
    });

    revalidatePath(`/forums/${postId}`);
    redirect(`/forums/${postId}`);
  } catch (error) {
    if (isRedirectError(error)) throw error;
    console.error("Error adding comment:", error);
    throw new Error("Failed to add comment");
  }
}
