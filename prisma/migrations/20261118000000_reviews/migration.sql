-- Reviews (one per user per title) and likes
CREATE TABLE IF NOT EXISTS "Review" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "mediaType" TEXT NOT NULL,
    "showId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "containsSpoilers" BOOLEAN NOT NULL DEFAULT false,
    "likeCount" INTEGER NOT NULL DEFAULT 0,
    "title" TEXT,
    "posterPath" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "editedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "Review_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "Review_userId_mediaType_showId_key" ON "Review"("userId", "mediaType", "showId");
CREATE INDEX IF NOT EXISTS "Review_mediaType_showId_deletedAt_likeCount_idx" ON "Review"("mediaType", "showId", "deletedAt", "likeCount");
CREATE INDEX IF NOT EXISTS "Review_mediaType_showId_createdAt_idx" ON "Review"("mediaType", "showId", "createdAt");
CREATE INDEX IF NOT EXISTS "Review_userId_createdAt_idx" ON "Review"("userId", "createdAt");

CREATE TABLE IF NOT EXISTS "ReviewLike" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT NOT NULL,
    "reviewId" TEXT NOT NULL,
    CONSTRAINT "ReviewLike_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ReviewLike_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ReviewLike_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "Review"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "ReviewLike_userId_reviewId_key" ON "ReviewLike"("userId", "reviewId");
CREATE INDEX IF NOT EXISTS "ReviewLike_reviewId_idx" ON "ReviewLike"("reviewId");

-- Reviews can be reported like forum posts and replies
ALTER TABLE "ModerationReport" ADD COLUMN IF NOT EXISTS "reviewId" TEXT;
DO $$ BEGIN
  ALTER TABLE "ModerationReport" ADD CONSTRAINT "ModerationReport_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "Review"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "ModerationReport_reporterId_reviewId_key" ON "ModerationReport"("reporterId", "reviewId");
CREATE INDEX IF NOT EXISTS "ModerationReport_reviewId_idx" ON "ModerationReport"("reviewId");
