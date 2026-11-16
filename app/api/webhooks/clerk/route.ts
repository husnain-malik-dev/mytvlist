import { Webhook } from "svix";
import { headers } from "next/headers";
import { WebhookEvent } from "@clerk/nextjs/server";
import { getPrisma } from "@/app/db/prisma";
import { logger } from "@/lib/logger";

type ClerkEmailAddress = {
  id?: string;
  email_address?: string;
};

type ClerkUserWebhookData = {
  id: string;
  email_addresses?: ClerkEmailAddress[];
  primary_email_address_id?: string | null;
  username?: string | null;
  image_url?: string | null;
};

export async function POST(req: Request) {
  const webhookSecret =
    process.env.CLERK_WEBHOOK_SIGNING_SECRET;

  if (!webhookSecret) {
    return new Response("Webhook secret is not configured", { status: 500 });
  }

  const headerPayload = await headers();
  const svixId = headerPayload.get("svix-id");
  const svixTimestamp = headerPayload.get("svix-timestamp");
  const svixSignature = headerPayload.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return new Response("Missing webhook headers", { status: 400 });
  }

  const rawBody = await req.text();
  const webhook = new Webhook(webhookSecret);
  let event: WebhookEvent;

  try {
    event = webhook.verify(rawBody, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as WebhookEvent;
  } catch (error) {
    logger.error("clerk_webhook_verification_failed", error);
    return new Response("Invalid webhook", { status: 400 });
  }

  try {
    if (event.type === "user.created" || event.type === "user.updated") {
      await upsertUser(event.data as ClerkUserWebhookData);
    } else if (event.type === "user.deleted") {
      await getPrisma().user.deleteMany({ where: { id: event.data.id } });
    }
  } catch (error) {
    logger.error("clerk_webhook_processing_failed", error, { eventType: event.type });
    return new Response("Webhook handling failed", { status: 500 });
  }

  return new Response("Webhook processed", { status: 200 });
}

async function upsertUser(data: ClerkUserWebhookData) {
  const primaryEmail = data.email_addresses?.find(
    (email) => email.id === data.primary_email_address_id,
  );
  const email = (primaryEmail?.email_address || data.email_addresses?.[0]?.email_address)
    ?.trim()
    .toLowerCase() || null;
  const userName = data.username?.trim() || null;

  await getPrisma().$transaction(async (tx) => {
    // Clerk is the source of truth: release a username/email still recorded
    // against another account whose own rename has not been synced yet, so
    // the unique constraints cannot block this user.
    if (userName) {
      await tx.user.updateMany({ where: { userName, NOT: { id: data.id } }, data: { userName: null } });
    }
    if (email) {
      await tx.user.updateMany({ where: { email, NOT: { id: data.id } }, data: { email: null } });
    }

    await tx.user.upsert({
      where: { id: data.id },
      create: {
        id: data.id,
        email,
        userName,
        imageUrl: data.image_url || null,
      },
      update: {
        email,
        userName,
        imageUrl: data.image_url || null,
      },
    });
  });
}
