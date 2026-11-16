import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const isCloudflareWorker =
  typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to initialize Prisma");
  }

  const adapter = new PrismaPg(
    isCloudflareWorker
      ? {
          connectionString,
          // Workers forbid reusing a socket opened while handling a different
          // request ("Cannot perform I/O on behalf of a different request").
          // Closing each pooled connection after a single checkout means no
          // socket ever outlives the request that opened it, so the client
          // itself can be shared safely.
          maxUses: 1,
          idleTimeoutMillis: 1_000,
          max: 5,
        }
      : { connectionString },
  );
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as typeof globalThis & {
  prismaGlobal?: PrismaClient;
};

/**
 * One PrismaClient per server process / Worker isolate.
 *
 * On Workers, starting a PrismaClient (it loads a WebAssembly query engine)
 * costs more CPU than the free plan's 10 ms per-request budget, so it must be
 * created once and reused rather than per request. For heavier production
 * traffic, put Cloudflare Hyperdrive in front of Postgres.
 */
export function getPrisma(): PrismaClient {
  globalForPrisma.prismaGlobal ??= createPrismaClient();
  return globalForPrisma.prismaGlobal;
}
