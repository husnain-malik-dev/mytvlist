import { currentUser } from "@clerk/nextjs/server";
import { getPrisma } from "@/app/db/prisma";

type ClerkUser = NonNullable<Awaited<ReturnType<typeof currentUser>>>;

export class SuspendedUserError extends Error {
  constructor() {
    super("This account has been suspended from community actions.");
    this.name = "SuspendedUserError";
  }
}

function getPrimaryEmail(clerkUser: ClerkUser) {
  const primary =
    clerkUser.emailAddresses.find((email) => email.id === clerkUser.primaryEmailAddressId) ??
    clerkUser.emailAddresses[0];
  return primary?.emailAddress?.trim().toLowerCase() || null;
}

/**
 * Makes sure the local User row mirrors Clerk.
 *
 * Usernames are unique locally but can change in Clerk at any time. If this
 * user's new username is still recorded against another account (whose rename
 * we have not synced yet), that stale claim is released first; Clerk is the
 * source of truth, so the stale row cannot legitimately own it any more.
 * Only writes when something actually changed.
 */
export async function syncDatabaseUser(clerkUser: ClerkUser) {
  const prisma = getPrisma();
  const email = getPrimaryEmail(clerkUser);
  const userName = clerkUser.username?.trim() || null;
  const imageUrl = clerkUser.imageUrl || null;

  const existing = await prisma.user.findUnique({ where: { id: clerkUser.id } });
  if (
    existing &&
    existing.email === email &&
    existing.userName === userName &&
    existing.imageUrl === imageUrl
  ) {
    return existing;
  }

  return prisma.$transaction(async (tx) => {
    if (userName) {
      await tx.user.updateMany({
        where: { userName, NOT: { id: clerkUser.id } },
        data: { userName: null },
      });
    }
    if (email) {
      await tx.user.updateMany({
        where: { email, NOT: { id: clerkUser.id } },
        data: { email: null },
      });
    }

    return tx.user.upsert({
      where: { id: clerkUser.id },
      create: { id: clerkUser.id, email, userName, imageUrl },
      update: { email, userName, imageUrl },
    });
  });
}

/**
 * Returns the signed-in user. Suspended users are rejected by default because
 * most callers are community (forum) actions. Personal features such as the
 * user's own watchlist pass `{ allowSuspended: true }`.
 */
export async function getAuthenticatedDatabaseUser(
  options: { allowSuspended?: boolean } = {},
) {
  const clerkUser = await currentUser();

  if (!clerkUser) {
    throw new Error("User not authenticated");
  }

  const databaseUser = await syncDatabaseUser(clerkUser);

  if (databaseUser.suspendedAt && !options.allowSuspended) {
    throw new SuspendedUserError();
  }

  return { clerkUser, databaseUser };
}

export function getUserProfileIdentifier(user: {
  id: string;
  username?: string | null;
  userName?: string | null;
}) {
  return encodeURIComponent(user.username || user.userName || user.id);
}
