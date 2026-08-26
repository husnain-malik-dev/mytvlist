
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as typeof globalThis & {
  prismaGlobal?: PrismaClient;
};

const prismaClientSingleton = () => {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to initialize Prisma");
  }

  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
};

let prismaClient = globalForPrisma.prismaGlobal;

export function getPrisma() {
  if (!prismaClient) {
    prismaClient = prismaClientSingleton();
    if (process.env.NODE_ENV !== "production") {
      globalForPrisma.prismaGlobal = prismaClient;
    }
  }

  return prismaClient;
}

