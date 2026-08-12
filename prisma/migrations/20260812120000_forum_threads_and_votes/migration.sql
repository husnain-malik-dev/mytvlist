ALTER TABLE "Post"
  ADD COLUMN IF NOT EXISTS "bodyText" TEXT,
  ADD COLUMN IF NOT EXISTS "linkedMediaType" TEXT,
  ADD COLUMN IF NOT EXISTS "linkedMediaId" INTEGER,
  ADD COLUMN IF NOT EXISTS "linkedMediaTitle" TEXT,
  ADD COLUMN IF NOT EXISTS "linkedMediaPoster" TEXT,
  ADD COLUMN IF NOT EXISTS "score" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS "editedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);

ALTER TABLE "Comment"
  ADD COLUMN IF NOT EXISTS "score" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "depth" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "editedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "parentId" TEXT;

UPDATE "Comment" SET "updatedAt" = "createdAt" WHERE "updatedAt" IS NULL;
ALTER TABLE "Comment" ALTER COLUMN "updatedAt" SET NOT NULL;

UPDATE "Post"
SET "lastActivityAt" = GREATEST("createdAt", "updatedAt")
WHERE "lastActivityAt" IS NOT NULL;

CREATE TABLE IF NOT EXISTS "PostVote" (
  "id" TEXT NOT NULL,
  "value" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "userId" TEXT NOT NULL,
  "postId" TEXT NOT NULL,
  CONSTRAINT "PostVote_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CommentVote" (
  "id" TEXT NOT NULL,
  "value" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "userId" TEXT NOT NULL,
  "commentId" TEXT NOT NULL,
  CONSTRAINT "CommentVote_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PostVote_userId_postId_key" ON "PostVote"("userId", "postId");
CREATE INDEX IF NOT EXISTS "PostVote_postId_value_idx" ON "PostVote"("postId", "value");
CREATE UNIQUE INDEX "CommentVote_userId_commentId_key" ON "CommentVote"("userId", "commentId");
CREATE INDEX IF NOT EXISTS "CommentVote_commentId_value_idx" ON "CommentVote"("commentId", "value");

CREATE INDEX IF NOT EXISTS "Post_lastActivityAt_id_idx" ON "Post"("lastActivityAt", "id");
CREATE INDEX IF NOT EXISTS "Post_deletedAt_createdAt_idx" ON "Post"("deletedAt", "createdAt");
CREATE INDEX IF NOT EXISTS "Comment_postId_parentId_createdAt_idx" ON "Comment"("postId", "parentId", "createdAt");
CREATE INDEX IF NOT EXISTS "Comment_parentId_idx" ON "Comment"("parentId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Comment_parentId_fkey') THEN
    ALTER TABLE "Comment"
      ADD CONSTRAINT "Comment_parentId_fkey"
      FOREIGN KEY ("parentId") REFERENCES "Comment"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PostVote_userId_fkey') THEN
    ALTER TABLE "PostVote"
      ADD CONSTRAINT "PostVote_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PostVote_postId_fkey') THEN
    ALTER TABLE "PostVote"
      ADD CONSTRAINT "PostVote_postId_fkey"
      FOREIGN KEY ("postId") REFERENCES "Post"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommentVote_userId_fkey') THEN
    ALTER TABLE "CommentVote"
      ADD CONSTRAINT "CommentVote_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommentVote_commentId_fkey') THEN
    ALTER TABLE "CommentVote"
      ADD CONSTRAINT "CommentVote_commentId_fkey"
      FOREIGN KEY ("commentId") REFERENCES "Comment"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
