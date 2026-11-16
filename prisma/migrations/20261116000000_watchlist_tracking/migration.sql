-- Private lists
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "listIsPrivate" BOOLEAN NOT NULL DEFAULT false;

-- Watch status, optional rating, progress, timestamps and a TMDB snapshot
ALTER TABLE "Userlist" ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'PLAN_TO_WATCH';
ALTER TABLE "Userlist" ALTER COLUMN "showRating" DROP NOT NULL;
ALTER TABLE "Userlist" ADD COLUMN IF NOT EXISTS "episodesWatched" INTEGER;
ALTER TABLE "Userlist" ADD COLUMN IF NOT EXISTS "title" TEXT;
ALTER TABLE "Userlist" ADD COLUMN IF NOT EXISTS "posterPath" TEXT;
ALTER TABLE "Userlist" ADD COLUMN IF NOT EXISTS "releaseYear" INTEGER;
ALTER TABLE "Userlist" ADD COLUMN IF NOT EXISTS "totalEpisodes" INTEGER;
ALTER TABLE "Userlist" ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Userlist" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Userlist" ADD COLUMN IF NOT EXISTS "completedAt" TIMESTAMP(3);

-- Every existing entry was saved with a rating, i.e. the user had watched it.
UPDATE "Userlist" SET "status" = 'COMPLETED' WHERE "showRating" IS NOT NULL AND "status" = 'PLAN_TO_WATCH';

CREATE INDEX IF NOT EXISTS "Userlist_userId_status_idx" ON "Userlist"("userId", "status");
CREATE INDEX IF NOT EXISTS "Userlist_userId_createdAt_idx" ON "Userlist"("userId", "createdAt");

-- Trigram indexes so the forum's case-insensitive `contains` search (ILIKE)
-- can use an index instead of scanning every post.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS "Post_title_trgm_idx" ON "Post" USING GIN ("title" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Post_bodyText_trgm_idx" ON "Post" USING GIN ("bodyText" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Post_linkedMediaTitle_trgm_idx" ON "Post" USING GIN ("linkedMediaTitle" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "User_userName_trgm_idx" ON "User" USING GIN ("userName" gin_trgm_ops);
