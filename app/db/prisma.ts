import { cache } from "react";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to initialize Prisma");
  }

  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

/**
 * Cloudflare Workers forbid reusing an I/O object (such as a pg socket) that
 * was opened while handling a different request ("Cannot perform I/O on
 * behalf of a different request"). A module-level client would be shared by
 * every request in the isolate, so on Workers we create one client per
 * request instead. React's `cache` scopes the value to the current server
 * request; outside a React request scope it simply creates a fresh client.
 *
 * For production traffic on Workers, put Cloudflare Hyperdrive in front of
 * Postgres and point DATABASE_URL at it so per-request connections are pooled.
 */
const isCloudflareWorker =
  typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

const getRequestScopedPrisma = cache(createPrismaClient);

const globalForPrisma = globalThis as typeof globalThis & {
  prismaGlobal?: PrismaClient;
};

export function getPrisma(): PrismaClient {
  if (isCloudflareWorker) return getRequestScopedPrisma();

  // Node.js: one long-lived client (kept on globalThis so dev HMR reuses it).
  globalForPrisma.prismaGlobal ??= createPrismaClient();
  return globalForPrisma.prismaGlobal;
}
