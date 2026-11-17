import { getPrisma } from "@/app/db/prisma";
import { getSeason, getTitleSyncData } from "@/lib/getMovies";
import { logger } from "@/lib/logger";
import type { MediaType } from "@/lib/routes";
import { daysBetween, isoDay, type EpisodeInfo, type SeasonSize } from "@/lib/episodes";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Shared, trimmed TMDB data per title, stored in Postgres (TitleCache).
 *
 * Up Next needs the episode schedule of every show a
 * user tracks. Asking TMDB for all of them on every visit would be slow and
 * would hit Cloudflare's per-request subrequest limit, so each page refreshes
 * at most a few stale titles per request and serves the rest from here.
 * Everyone benefits: one user's visit refreshes a show for every other fan.
 */

// v2 dropped streaming providers; older rows are refetched once.
const CACHE_VERSION = 2;
const MAX_STORED_SEASONS = 4;
const HOUR = 60 * 60 * 1000;

type SnapshotBase = {
  v: number;
  title: string | null;
  posterPath: string | null;
  backdropPath: string | null;
  status: string | null;
};

export type TvSnapshot = SnapshotBase & {
  kind: "tv";
  seasons: SeasonSize[];
  totalEpisodes: number | null;
  lastEpisode: EpisodeInfo | null;
  nextEpisode: EpisodeInfo | null;
  /** Episode lists for the seasons people are currently watching. */
  seasonEpisodes: Record<string, EpisodeInfo[]>;
};

export type MovieSnapshot = SnapshotBase & {
  kind: "movie";
  releaseDate: string | null;
  runtime: number | null;
};

export type TitleSnapshot = TvSnapshot | MovieSnapshot;

export type SnapshotRequest = {
  mediaType: MediaType;
  showId: string;
  /** For TV: the season whose episode list this viewer needs (e.g. their next episode). */
  wantSeason?: (snapshot: TvSnapshot) => number | null;
};

export const snapshotKey = (mediaType: string, showId: string) => `${mediaType}:${showId}`;

// ---------------------------------------------------------------------------
// Parsing TMDB responses into snapshots

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

const str = (value: unknown) => (typeof value === "string" && value.trim() ? value : null);
const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : null);

function parseEpisode(raw: unknown): EpisodeInfo | null {
  if (!isRecord(raw)) return null;
  const season = num(raw.season_number);
  const episode = num(raw.episode_number);
  if (season === null || episode === null) return null;
  return {
    season,
    episode,
    name: str(raw.name),
    airDate: str(raw.air_date),
    runtime: num(raw.runtime),
    stillPath: str(raw.still_path),
    type: str(raw.episode_type),
  };
}

function parseSeasonEpisodes(raw: unknown): EpisodeInfo[] | null {
  if (!isRecord(raw) || !Array.isArray(raw.episodes)) return null;
  return raw.episodes.map(parseEpisode).filter((episode): episode is EpisodeInfo => episode !== null);
}

function buildSnapshot(
  mediaType: MediaType,
  data: Record<string, unknown>,
  previous: TitleSnapshot | undefined,
  extraSeasons: Record<string, EpisodeInfo[]>,
): TitleSnapshot {
  const base = {
    v: CACHE_VERSION,
    title: str(data.title) ?? str(data.name),
    posterPath: str(data.poster_path),
    backdropPath: str(data.backdrop_path),
    status: str(data.status),
  };

  if (mediaType === "movie") {
    return { ...base, kind: "movie", releaseDate: str(data.release_date), runtime: num(data.runtime) };
  }

  const seasons: SeasonSize[] = (Array.isArray(data.seasons) ? data.seasons : [])
    .filter(isRecord)
    .map((season) => ({
      season: num(season.season_number) ?? -1,
      episodeCount: num(season.episode_count) ?? 0,
      airDate: str(season.air_date),
    }))
    .filter((season) => season.season >= 0);

  // Keep previously fetched episode lists only while that season's size is unchanged.
  const seasonEpisodes: Record<string, EpisodeInfo[]> = {};
  const previousTv = previous?.kind === "tv" ? previous : undefined;
  for (const [season, episodes] of Object.entries(previousTv?.seasonEpisodes ?? {})) {
    const size = seasons.find((item) => String(item.season) === season)?.episodeCount;
    if (size !== undefined && size === episodes.length) seasonEpisodes[season] = episodes;
  }
  for (const [key, value] of Object.entries(data)) {
    const match = /^season\/(\d+)$/.exec(key);
    const episodes = match ? parseSeasonEpisodes(value) : null;
    if (match && episodes) seasonEpisodes[match[1]] = episodes;
  }
  Object.assign(seasonEpisodes, extraSeasons);
  const trimmedSeasons = Object.fromEntries(Object.entries(seasonEpisodes).slice(-MAX_STORED_SEASONS));

  return {
    ...base,
    kind: "tv",
    seasons,
    totalEpisodes: num(data.number_of_episodes),
    lastEpisode: parseEpisode(data.last_episode_to_air),
    nextEpisode: parseEpisode(data.next_episode_to_air),
    seasonEpisodes: trimmedSeasons,
  };
}

// ---------------------------------------------------------------------------
// Freshness

/** How long a snapshot stays fresh: shorter when something is about to change. */
export function snapshotTtl(snapshot: TitleSnapshot, today: string): number {
  if (snapshot.kind === "movie") {
    const days = snapshot.releaseDate ? daysBetween(today, snapshot.releaseDate) : Number.NaN;
    if (Number.isFinite(days) && days < -180) return 72 * HOUR; // old film: nothing changes
    return 12 * HOUR;
  }
  if (snapshot.status === "Ended" || snapshot.status === "Canceled") return 7 * 24 * HOUR;
  const near = (date: string | null | undefined) => {
    if (!date) return false;
    const days = daysBetween(today, date);
    return Number.isFinite(days) && Math.abs(days) <= 2;
  };
  if (near(snapshot.nextEpisode?.airDate) || near(snapshot.lastEpisode?.airDate)) return 3 * HOUR;
  return 12 * HOUR;
}

function isUsable(value: unknown, mediaType: string): value is TitleSnapshot {
  return isRecord(value) && value.v === CACHE_VERSION && value.kind === mediaType;
}

// ---------------------------------------------------------------------------
// Loading

type LoadOptions = {
  /** Max titles to (re)fetch from TMDB in this request. 0 = cache only. */
  fetchBudget: number;
};

export type SnapshotLoadResult = {
  snapshots: Map<string, TitleSnapshot>;
  /** Titles with no data yet because the fetch budget ran out. */
  pending: number;
};

/**
 * Returns snapshots for the requested titles. Requests are in priority order:
 * the first stale/missing ones get refreshed, within `fetchBudget`.
 */
export async function loadTitleSnapshots(
  requests: SnapshotRequest[],
  { fetchBudget }: LoadOptions,
): Promise<SnapshotLoadResult> {
  const snapshots = new Map<string, TitleSnapshot>();
  if (requests.length === 0) return { snapshots, pending: 0 };

  const unique = new Map<string, SnapshotRequest>();
  for (const request of requests) {
    const key = snapshotKey(request.mediaType, request.showId);
    if (!unique.has(key)) unique.set(key, request);
  }

  const tvIds = [...unique.values()].filter((item) => item.mediaType === "tv").map((item) => item.showId);
  const movieIds = [...unique.values()].filter((item) => item.mediaType === "movie").map((item) => item.showId);
  const rows = await getPrisma().titleCache.findMany({
    where: {
      OR: [
        ...(tvIds.length ? [{ mediaType: "tv", showId: { in: tvIds } }] : []),
        ...(movieIds.length ? [{ mediaType: "movie", showId: { in: movieIds } }] : []),
      ],
    },
  });

  const now = Date.now();
  const today = isoDay(new Date(now));
  const cached = new Map<string, { snapshot: TitleSnapshot; fetchedAt: Date }>();
  for (const row of rows) {
    if (isUsable(row.data, row.mediaType)) {
      cached.set(snapshotKey(row.mediaType, row.showId), { snapshot: row.data, fetchedAt: row.fetchedAt });
    }
  }

  const toFetch: { request: SnapshotRequest; previous?: TitleSnapshot; seasons: number[] }[] = [];
  let pending = 0;
  for (const [key, request] of unique) {
    const entry = cached.get(key);
    if (entry) snapshots.set(key, entry.snapshot);

    const snapshot = entry?.snapshot;
    const wantedSeason = snapshot?.kind === "tv" ? request.wantSeason?.(snapshot) ?? null : null;
    const needsSeason = wantedSeason !== null && snapshot?.kind === "tv" && !snapshot.seasonEpisodes[String(wantedSeason)];
    const stale =
      !snapshot ||
      now - entry.fetchedAt.getTime() > snapshotTtl(snapshot, today) ||
      needsSeason;

    if (!stale) continue;
    if (toFetch.length < fetchBudget) {
      toFetch.push({ request, previous: snapshot, seasons: wantedSeason !== null ? [wantedSeason] : [] });
    } else if (!snapshot) {
      pending += 1;
    }
  }

  if (toFetch.length === 0) return { snapshots, pending };

  const fetched = await Promise.all(
    toFetch.map(async ({ request, previous, seasons }) => {
      try {
        const data = await getTitleSyncData(request.mediaType, request.showId, seasons);
        let snapshot = buildSnapshot(request.mediaType, data, previous, {});

        // First time we see a show we only learn which season the viewer needs
        // after reading its season sizes, so fetch that season now.
        if (snapshot.kind === "tv" && request.wantSeason) {
          const season = request.wantSeason(snapshot);
          if (season !== null && !snapshot.seasonEpisodes[String(season)]) {
            const episodes = parseSeasonEpisodes(await getSeason(request.showId, season).catch(() => null));
            if (episodes) snapshot = { ...snapshot, seasonEpisodes: { ...snapshot.seasonEpisodes, [String(season)]: episodes } };
          }
        }
        return { request, snapshot };
      } catch (error) {
        logger.warn("title_cache_refresh_failed", { mediaType: request.mediaType, showId: request.showId, error: String(error) });
        if (!previous) pending += 1;
        return null;
      }
    }),
  );

  const successful = fetched.filter((item): item is { request: SnapshotRequest; snapshot: TitleSnapshot } => item !== null);
  for (const { request, snapshot } of successful) snapshots.set(snapshotKey(request.mediaType, request.showId), snapshot);

  if (successful.length > 0) {
    const fetchedAt = new Date(now);
    try {
      // One transaction = one database connection for all the writes.
      await getPrisma().$transaction(
        successful.map(({ request, snapshot }) => {
          const data = snapshot as unknown as Prisma.InputJsonValue;
          return getPrisma().titleCache.upsert({
            where: { mediaType_showId: { mediaType: request.mediaType, showId: request.showId } },
            create: { mediaType: request.mediaType, showId: request.showId, data, fetchedAt },
            update: { data, fetchedAt },
          });
        }),
      );
    } catch (error) {
      // The page still renders with the fresh data; it just isn't saved.
      logger.error("title_cache_write_failed", error, { count: successful.length });
    }
  }

  return { snapshots, pending };
}

/** Single title, refreshing it if stale. Used by server actions. */
export async function getTitleSnapshot(mediaType: MediaType, showId: string) {
  const { snapshots } = await loadTitleSnapshots([{ mediaType, showId }], { fetchBudget: 1 });
  return snapshots.get(snapshotKey(mediaType, showId)) ?? null;
}

/** Episode details for a position, if that season's list is cached. */
export function findEpisode(snapshot: TvSnapshot, season: number, episode: number): EpisodeInfo | null {
  return snapshot.seasonEpisodes[String(season)]?.find((item) => item.episode === episode) ?? null;
}
