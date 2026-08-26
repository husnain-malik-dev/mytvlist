import { currentUser } from "@clerk/nextjs/server";
import { getPrisma } from "@/app/db/prisma";

export async function getAuthenticatedDatabaseUser() {
  const clerkUser = await currentUser();

  if (!clerkUser) {
    throw new Error("User not authenticated");
  }

  const email =
    clerkUser.emailAddresses[0]?.emailAddress?.trim().toLowerCase() || null;
  const userName = clerkUser.username?.trim() || null;

  const databaseUser = await getPrisma().user.upsert({
    where: { id: clerkUser.id },
    create: {
      id: clerkUser.id,
      email,
      userName,
      imageUrl: clerkUser.imageUrl || null,
    },
    update: {
      email,
      userName,
      imageUrl: clerkUser.imageUrl || null,
    },
  });

  if (databaseUser.suspendedAt) {
    throw new Error("This account has been suspended from community actions.");
  }

  return { clerkUser, databaseUser };
}

export function getUserProfileIdentifier(user: {
  id: string;
  username?: string | null;
}) {
  return encodeURIComponent(user.username || user.id);
}
