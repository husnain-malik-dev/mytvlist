CREATE TABLE IF NOT EXISTS "User" (
  "id" TEXT NOT NULL,
  "email" TEXT,
  "imageUrl" TEXT,
  "userName" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Userlist" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "mediaType" TEXT NOT NULL,
  "showId" TEXT NOT NULL,
  "showRating" INTEGER NOT NULL,
  CONSTRAINT "Userlist_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Post" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "textContent" TEXT,
  "imageString" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "userId" TEXT,
  CONSTRAINT "Post_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Comment" (
  "id" TEXT NOT NULL,
  "text" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "userId" TEXT,
  "postId" TEXT,
  CONSTRAINT "Comment_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Comment" ADD COLUMN IF NOT EXISTS "userId" TEXT;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'Comment'
      AND column_name = 'c_username'
  ) THEN
    UPDATE "Comment" AS comment
    SET "userId" = "User"."id"
    FROM "User"
    WHERE comment."c_username" IS NOT NULL
      AND comment."c_username" = "User"."userName";

    ALTER TABLE "Comment" DROP CONSTRAINT IF EXISTS "Comment_c_username_fkey";
    ALTER TABLE "Comment" DROP COLUMN "c_username";
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX IF NOT EXISTS "User_userName_key" ON "User"("userName");
CREATE UNIQUE INDEX IF NOT EXISTS "Userlist_userId_mediaType_showId_key"
  ON "Userlist"("userId", "mediaType", "showId");
CREATE INDEX IF NOT EXISTS "Comment_postId_createdAt_idx"
  ON "Comment"("postId", "createdAt");
CREATE INDEX IF NOT EXISTS "Post_createdAt_idx" ON "Post"("createdAt");

ALTER TABLE "Userlist" DROP CONSTRAINT IF EXISTS "Userlist_userId_fkey";
ALTER TABLE "Userlist"
  ADD CONSTRAINT "Userlist_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Post" DROP CONSTRAINT IF EXISTS "Post_userId_fkey";
ALTER TABLE "Post"
  ADD CONSTRAINT "Post_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Comment" DROP CONSTRAINT IF EXISTS "Comment_userId_fkey";
ALTER TABLE "Comment"
  ADD CONSTRAINT "Comment_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Comment" DROP CONSTRAINT IF EXISTS "Comment_postId_fkey";
ALTER TABLE "Comment"
  ADD CONSTRAINT "Comment_postId_fkey"
  FOREIGN KEY ("postId") REFERENCES "Post"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
