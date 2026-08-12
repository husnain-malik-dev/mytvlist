ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "suspendedAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "ModerationReport" (
  "id" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "details" TEXT,
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolvedAt" TIMESTAMP(3),
  "reporterId" TEXT NOT NULL,
  "postId" TEXT,
  "commentId" TEXT,
  CONSTRAINT "ModerationReport_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "RateLimitBucket" (
  "id" TEXT NOT NULL,
  "count" INTEGER NOT NULL,
  "resetAt" TIMESTAMP(3) NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "RateLimitBucket_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ModerationReport_reporterId_postId_key" ON "ModerationReport"("reporterId", "postId");
CREATE UNIQUE INDEX IF NOT EXISTS "ModerationReport_reporterId_commentId_key" ON "ModerationReport"("reporterId", "commentId");
CREATE INDEX IF NOT EXISTS "ModerationReport_status_createdAt_idx" ON "ModerationReport"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "ModerationReport_postId_idx" ON "ModerationReport"("postId");
CREATE INDEX IF NOT EXISTS "ModerationReport_commentId_idx" ON "ModerationReport"("commentId");
CREATE INDEX IF NOT EXISTS "RateLimitBucket_resetAt_idx" ON "RateLimitBucket"("resetAt");

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ModerationReport_reporterId_fkey') THEN
    ALTER TABLE "ModerationReport" ADD CONSTRAINT "ModerationReport_reporterId_fkey"
      FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ModerationReport_postId_fkey') THEN
    ALTER TABLE "ModerationReport" ADD CONSTRAINT "ModerationReport_postId_fkey"
      FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ModerationReport_commentId_fkey') THEN
    ALTER TABLE "ModerationReport" ADD CONSTRAINT "ModerationReport_commentId_fkey"
      FOREIGN KEY ("commentId") REFERENCES "Comment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
