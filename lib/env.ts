import { z } from "zod";

const nonEmpty = z.string().trim().min(1);

const serverEnvSchema = z.object({
  DATABASE_URL: nonEmpty,
  TMDB_API_KEY: nonEmpty,
  CLERK_SECRET_KEY: nonEmpty,
  CLERK_WEBHOOK_SIGNING_SECRET: nonEmpty.optional(),
  UPLOADTHING_TOKEN: nonEmpty,
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: nonEmpty,
  NEXT_PUBLIC_APP_URL: z.string().url().optional(),
  SUPPORT_EMAIL: z.string().email().optional(),
  ADMIN_USER_IDS: z.string().optional(),
});

let validated: z.infer<typeof serverEnvSchema> | undefined;

export function getServerEnv() {
  if (validated) return validated;

  const result = serverEnvSchema.safeParse(process.env);
  if (!result.success) {
    const missing = result.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Invalid production configuration: ${missing}`);
  }

  validated = result.data;
  return validated;
}

export const getTmdbApiKey = () => getServerEnv().TMDB_API_KEY;

export function getAppUrl() {
  return process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "http://localhost:3000";
}

/** Returns the configured support address, or null when none is set (callers hide it). */
export function getSupportEmail(): string | null {
  const email = process.env.SUPPORT_EMAIL?.trim();
  return email && z.string().email().safeParse(email).success ? email : null;
}

export function isAdmin(userId: string | null | undefined) {
  if (!userId) return false;
  return new Set((process.env.ADMIN_USER_IDS || "").split(",").map((id) => id.trim()).filter(Boolean)).has(userId);
}
