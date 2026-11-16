/**
 * Cloudflare Worker entry.
 *
 * `fetch` is vinext's normal app handler (pages, API routes, assets).
 * `scheduled` runs on the cron in wrangler.jsonc and keeps the Supabase
 * database from being paused: free Supabase projects pause after 7 days
 * without activity, so a tiny query every 3 days keeps it awake.
 */
import { Client } from "pg";
import app from "vinext/server/fetch-handler";

type Env = { DATABASE_URL?: string };
type ScheduledEvent = { cron: string; scheduledTime: number };
type Ctx = { waitUntil(promise: Promise<unknown>): void };

async function pingDatabase(env: Env) {
  // A bare `pg` connection (not Prisma): starting Prisma's query engine costs
  // more CPU than a cron invocation is allowed on the free plan.
  const connectionString = env.DATABASE_URL ?? process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not configured");

  const client = new Client({ connectionString, connectionTimeoutMillis: 10_000 });
  const startedAt = Date.now();
  await client.connect();
  try {
    await client.query("SELECT 1");
    console.log(JSON.stringify({ event: "db_keepalive_ok", latencyMs: Date.now() - startedAt }));
  } finally {
    await client.end();
  }
}

const worker = {
  fetch: app.fetch,

  async scheduled(event: ScheduledEvent, env: Env, ctx: Ctx) {
    ctx.waitUntil(
      pingDatabase(env).catch((error: unknown) => {
        console.error(JSON.stringify({ event: "db_keepalive_failed", cron: event.cron, error: String(error) }));
        throw error; // mark the cron run as failed in the dashboard
      }),
    );
  },
};

export default worker;
