-- Shared cache of trimmed TMDB data (episode schedule, season sizes, providers)
CREATE TABLE IF NOT EXISTS "TitleCache" (
    "mediaType" TEXT NOT NULL,
    "showId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "TitleCache_pkey" PRIMARY KEY ("mediaType", "showId")
);
