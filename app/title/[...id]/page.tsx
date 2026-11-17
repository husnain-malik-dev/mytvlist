import type { Metadata } from "next";
import { cache } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import dayjs from "dayjs";
import { CalendarClock, ChevronLeft, PlayCircle, Star } from "lucide-react";
import { auth } from "@clerk/nextjs/server";
import { getPrisma } from "@/app/db/prisma";
import ShowDetailSlider from "@/components/ShowDetailSlider";
import ReviewSection from "@/components/reviews/ReviewSection";
import TitleListForm from "@/components/TitleListForm";
import { formatEpisodeCode, getUpNextState, isoDay, type EpisodeInfo } from "@/lib/episodes";
import { getShowPageData } from "@/lib/getMovies";
import getImagePath from "@/lib/getImagePath";
import { logger } from "@/lib/logger";
import { parseReviewSort } from "@/lib/reviews";
import { getTitlePath, MediaType, slugifyTitle } from "@/lib/routes";
import { isWatchStatus } from "@/lib/watchlist";
import type { EpisodeSummary, ShowCredits, ShowDetails } from "@/typings";

type SearchParams = { sort?: string | string[] };
type PageProps = { params: Promise<{ id: string[] }>; searchParams?: Promise<SearchParams> };

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

/**
 * /title/{type}/{slug}/{id}           title page
 * /title/{type}/{slug}/{id}/reviews   all reviews for the title
 */
function parseParams(id: string[]) {
  const [mediaType, slug, showId, subpage] = id;
  if (
    (id.length !== 3 && !(id.length === 4 && subpage === "reviews")) ||
    (mediaType !== "movie" && mediaType !== "tv") ||
    !showId ||
    !/^\d+$/.test(showId)
  ) {
    return null;
  }
  return { mediaType: mediaType as MediaType, slug: slug ?? "", showId, isReviews: subpage === "reviews" };
}

/** One canonical URL per title, e.g. /title/movie/spider-man-homecoming/315635 */
function redirectToCanonicalSlug(mediaType: MediaType, slug: string, showId: string, title: string, isReviews = false) {
  let requestedSlug = slug;
  try {
    requestedSlug = decodeURIComponent(slug);
  } catch {
    // malformed escape: keep the raw value, which will not match
  }
  if (requestedSlug !== slugifyTitle(title)) {
    permanentRedirect(`${getTitlePath(mediaType, title, showId)}${isReviews ? "/reviews" : ""}`);
  }
}

// Shared by generateMetadata and the page so TMDB is only asked once per request.
const loadShow = cache(async (mediaType: MediaType, showId: string) => {
  try {
    return await getShowPageData(mediaType, showId);
  } catch {
    return null;
  }
});

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const parsed = parseParams((await params).id);
  if (!parsed) notFound();
  const pageData = await loadShow(parsed.mediaType, parsed.showId);
  if (!pageData) notFound();

  const { details } = pageData;
  const title = details.title || details.name || "Untitled";
  // Metadata resolves before streaming starts for crawlers, so redirecting
  // here gives search engines a real 308 (browsers get the same redirect).
  redirectToCanonicalSlug(parsed.mediaType, parsed.slug, parsed.showId, title, parsed.isReviews);
  const year = (details.release_date || details.first_air_date)?.slice(0, 4);
  const heading = year ? `${title} (${year})` : title;
  const description =
    details.overview?.slice(0, 200) ||
    `Track ${title} on MY TV LIST: rate it, log your progress, and discuss it with the community.`;
  const canonical = getTitlePath(parsed.mediaType, title, parsed.showId);
  const images = details.poster_path ? [getImagePath(details.poster_path, false, "w500")] : undefined;

  if (parsed.isReviews) {
    const query = (await searchParams) ?? {};
    const reviewsPath = `${canonical}/reviews`;
    // Only the default sort is indexable; other sorts are the same reviews reordered.
    const isDefault = !first(query.sort);
    return {
      title: `Reviews of ${heading}`,
      description: `Read what the mytvlist community thinks of ${title}, and add your own review.`,
      alternates: { canonical: reviewsPath },
      robots: isDefault ? undefined : { index: false, follow: true },
      openGraph: { title: `Reviews of ${heading}`, url: reviewsPath, images },
    };
  }

  return {
    title: heading,
    description,
    alternates: { canonical },
    openGraph: {
      type: parsed.mediaType === "movie" ? "video.movie" : "video.tv_show",
      title: heading,
      description,
      url: canonical,
      images,
    },
    twitter: { card: images ? "summary_large_image" : "summary", title: heading, description, images },
  };
}

function formatRuntime(totalMinutes?: number) {
  if (!totalMinutes) return null;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h${minutes ? ` ${minutes}m` : ""}`;
}

function toEpisodeInfo(episode: EpisodeSummary | null | undefined): EpisodeInfo | null {
  if (!episode) return null;
  return {
    season: episode.season_number,
    episode: episode.episode_number,
    name: episode.name || null,
    airDate: episode.air_date || null,
    runtime: null,
    stillPath: null,
    type: episode.episode_type || null,
  };
}

/** One line under the list controls: what this viewer should watch next. */
function getViewerNextNote(data: ShowDetails, entry: { status: string; episodesWatched: number | null }) {
  if (entry.status === "DROPPED" || entry.status === "PLAN_TO_WATCH") return null;
  // Completed before episode tracking existed: progress unknown.
  if (entry.status === "COMPLETED" && entry.episodesWatched === null) return null;
  const state = getUpNextState(
    {
      seasons: (data.seasons ?? []).map((season) => ({
        season: season.season_number,
        episodeCount: season.episode_count ?? 0,
        airDate: season.air_date ?? null,
      })),
      lastEpisode: toEpisodeInfo(data.last_episode_to_air),
      nextEpisode: toEpisodeInfo(data.next_episode_to_air),
      status: data.status || null,
    },
    entry.episodesWatched ?? 0,
    isoDay(new Date()),
  );
  if (state.kind === "next") {
    const lead = entry.status === "COMPLETED" ? "New episodes are out." : "Up next for you:";
    return { icon: "play" as const, text: `${lead} ${formatEpisodeCode(state.position)}${state.remaining > 1 ? ` · ${state.remaining} to catch up on` : ""}` };
  }
  if (state.kind === "caught-up" && state.upcoming?.airDate) {
    return {
      icon: "calendar" as const,
      text: `You're caught up. ${formatEpisodeCode(state.upcoming)} airs ${dayjs(state.upcoming.airDate).format("ddd, MMM D")}.`,
    };
  }
  return null;
}

function getPeople(credits: ShowCredits, jobs: string[]) {
  return credits.crew
    .filter((person) => jobs.includes(person.job))
    .map((person) => person.name)
    .filter((name, index, people) => people.indexOf(name) === index);
}

export default async function TitlePage({ params, searchParams }: PageProps) {
  const parsed = parseParams((await params).id);
  if (!parsed) notFound();
  const { mediaType, slug, showId, isReviews } = parsed;
  const query = (await searchParams) ?? {};
  const reviewSort = parseReviewSort(first(query.sort));

  // A TMDB failure means "not found"; an auth/DB failure must not masquerade as a 404.
  const [pageData, { userId }] = await Promise.all([loadShow(mediaType, showId), auth()]);
  if (!pageData) notFound();

  const data: ShowDetails = pageData.details;
  const title = data.title || data.name || "Untitled";

  redirectToCanonicalSlug(mediaType, slug, showId, title, isReviews);

  const releaseDate = data.release_date || data.first_air_date;
  let listEntry: Awaited<ReturnType<ReturnType<typeof getPrisma>["userlist"]["findUnique"]>> = null;
  if (userId) {
    try {
      listEntry = await getPrisma().userlist.findUnique({
        where: { userId_mediaType_showId: { userId, mediaType, showId } },
      });
    } catch (error) {
      // Still render the title page; only the list controls lose their state.
      logger.error("title_page_list_entry_failed", error, { mediaType, showId });
    }
  }
  const titlePath = getTitlePath(mediaType, title, showId);
  const reviewProps = {
    mediaType,
    showId,
    title,
    titlePath,
    viewerId: userId ?? null,
    viewerRating: listEntry?.showRating ?? null,
    viewerOnList: Boolean(listEntry),
    sort: reviewSort,
    schemaType: mediaType === "movie" ? ("Movie" as const) : ("TVSeries" as const),
  };

  if (isReviews) {
    const year = releaseDate ? dayjs(releaseDate).format("YYYY") : null;
    return (
      <main className="min-h-screen bg-background pb-24 pt-16">
        <div className="mx-auto max-w-[880px] px-4 sm:px-6 lg:px-8">
          <Link
            href={titlePath}
            className="-ml-1 mt-10 inline-flex items-center gap-1 rounded-full py-1 pl-1 pr-3 text-[13px] text-muted-foreground transition-colors hover:text-foreground sm:mt-16"
          >
            <ChevronLeft className="h-4 w-4" />
            {title}
          </Link>
          <div className="mt-6 flex items-center gap-4">
            <div className="relative aspect-[2/3] w-16 shrink-0 overflow-hidden rounded-lg bg-secondary ring-1 ring-inset ring-white/[0.08]">
              {data.poster_path && (
                <Image src={getImagePath(data.poster_path, false, "w185")} alt="" fill sizes="64px" className="object-cover" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[13px] text-muted-foreground">
                {mediaType === "movie" ? "Movie" : "Series"}
                {year ? ` · ${year}` : ""}
              </p>
              <p className="truncate text-2xl font-semibold tracking-[-0.03em] text-foreground">{title}</p>
            </div>
          </div>
          <ReviewSection {...reviewProps} mode="full" />
        </div>
      </main>
    );
  }

  const nextNote = mediaType === "tv" && listEntry ? getViewerNextNote(data, listEntry) : null;
  const directors = getPeople(pageData.credits, ["Director"]);
  const writers = getPeople(pageData.credits, ["Screenplay", "Story", "Writer"]);
  const creators = data.created_by?.map((person) => person.name) ?? [];
  const runtime = formatRuntime(data.runtime);
  const typeLabel = mediaType === "movie" ? "Movie" : "Series";

  const year = releaseDate ? dayjs(releaseDate).format("YYYY") : null;
  const castAndCrew = (mediaType === "movie" ? directors : creators).join(", ");
  const facts: { label: string; value: string }[] = [
    { label: "Status", value: data.status || "Unknown" },
    releaseDate ? { label: mediaType === "movie" ? "Released" : "First aired", value: dayjs(releaseDate).format("MMMM D, YYYY") } : null,
    mediaType === "movie"
      ? { label: "Runtime", value: runtime || "Unknown" }
      : { label: "Episodes", value: data.number_of_episodes?.toString() || "Unknown" },
    castAndCrew ? { label: mediaType === "movie" ? "Directed by" : "Created by", value: castAndCrew } : null,
    writers.length ? { label: "Written by", value: writers.join(", ") } : null,
  ].filter((fact): fact is { label: string; value: string } => fact !== null);

  return (
    <main className="min-h-screen bg-background pb-24">
      <section className="relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-[560px] md:h-[620px]" aria-hidden="true">
          {data.backdrop_path && (
            <Image
              src={getImagePath(data.backdrop_path, false, "w1280")}
              alt=""
              fill
              priority
              className="img-fade object-cover object-[center_20%] opacity-40"
              sizes="100vw"
            />
          )}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,hsl(var(--background))_0%,hsl(var(--background)/0.6)_45%,hsl(var(--background)/0.2)_100%)]" />
          <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-background via-background/80 to-transparent" />
        </div>

        <div className="relative mx-auto max-w-[1320px] px-4 pt-24 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="-ml-1 inline-flex items-center gap-1 rounded-full py-1 pl-1 pr-3 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
          >
            <ChevronLeft className="h-4 w-4" />
            Discover
          </Link>

          <div className="mt-8 grid gap-8 md:grid-cols-[220px_minmax(0,1fr)] md:gap-12 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-16">
            <div className="w-36 sm:w-44 md:w-full">
              <div className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-secondary shadow-[0_32px_64px_-24px_rgba(0,0,0,0.9)] ring-1 ring-inset ring-white/[0.08]">
                {data.poster_path && (
                  <Image
                    src={getImagePath(data.poster_path, false, "w500")}
                    alt={`${title} poster`}
                    fill
                    priority
                    className="img-fade object-cover"
                    sizes="(min-width: 1024px) 260px, (min-width: 768px) 220px, 176px"
                  />
                )}
              </div>
            </div>

            <div className="min-w-0 md:pt-6">
              <p className="text-[13px] text-muted-foreground">{typeLabel}</p>
              <h1 className="mt-2 text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-foreground sm:text-5xl lg:text-6xl">
                {title}
              </h1>
              {data.tagline && <p className="mt-3 text-[15px] text-muted-foreground">{data.tagline}</p>}

              <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[13px] text-muted-foreground">
                {year && <span>{year}</span>}
                {runtime && <><span aria-hidden="true">·</span><span>{runtime}</span></>}
                {data.vote_average > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-rating">
                      <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                      {data.vote_average.toFixed(1)}
                      <span className="text-muted-foreground">({data.vote_count.toLocaleString()})</span>
                    </span>
                  </>
                )}
              </p>

              {data.genres.length > 0 && (
                <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Genres">
                  {data.genres.map((genre) => (
                    <li key={genre.id} className="rounded-full border border-border px-3 py-1 text-xs text-foreground/80">
                      {genre.name}
                    </li>
                  ))}
                </ul>
              )}

              <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-foreground/75">
                {data.overview || "No overview is available for this title yet."}
              </p>

              <div className="mt-8">
                <TitleListForm
                  mediaType={mediaType}
                  showId={showId}
                  isSignedIn={Boolean(userId)}
                  totalEpisodes={data.number_of_episodes ?? null}
                  entry={
                    listEntry
                      ? {
                          status: isWatchStatus(listEntry.status) ? listEntry.status : "PLAN_TO_WATCH",
                          showRating: listEntry.showRating,
                          episodesWatched: listEntry.episodesWatched,
                        }
                      : null
                  }
                />
                {nextNote && (
                  <p className="mt-4 flex items-center gap-2 text-[13px] text-muted-foreground">
                    {nextNote.icon === "play" ? (
                      <PlayCircle className="h-4 w-4 shrink-0 text-signal" aria-hidden="true" />
                    ) : (
                      <CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {nextNote.text}{" "}
                      <Link href="/up-next" className="text-foreground underline-offset-4 hover:underline">
                        Open Up next
                      </Link>
                    </span>
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <dl className="mt-16 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-border pt-8 sm:grid-cols-3 lg:grid-cols-5">
          {facts.map((fact) => (
            <div key={fact.label} className="min-w-0">
              <dt className="text-[13px] text-muted-foreground">{fact.label}</dt>
              <dd className="mt-1 break-words text-sm text-foreground">{fact.value}</dd>
            </div>
          ))}
        </dl>

        <ShowDetailSlider title="Cast" movies={pageData.credits.cast} />
        <ReviewSection {...reviewProps} mode="preview" />
        <ShowDetailSlider title="More like this" movies={pageData.similar.results} />
        <ShowDetailSlider title="Recommended" movies={pageData.recommendations.results} />
      </div>
    </main>
  );
}
