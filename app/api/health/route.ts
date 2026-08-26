import { NextResponse } from "next/server";
import { getPrisma } from "@/app/db/prisma";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  try {
    await Promise.race([
      getPrisma().$queryRaw`SELECT 1`,
      new Promise((_, reject) => setTimeout(() => reject(new Error("Database health check timed out")), 3000)),
    ]);
    return NextResponse.json(
      { status: "ok", database: "reachable", timestamp: new Date().toISOString(), latencyMs: Date.now() - startedAt },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    logger.error("health_check_failed", error);
    return NextResponse.json(
      { status: "unhealthy", database: "unreachable", timestamp: new Date().toISOString() },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
