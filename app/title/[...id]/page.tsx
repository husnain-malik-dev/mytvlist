import type { Metadata } from "next";
import { cache } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import dayjs from "dayjs";
import { ArrowLeft, CalendarDays, Clock3, Film, Star, Tv } from "lucide-react";
import { auth } from "@clerk/nextjs/server";
import { getPrisma } from "@/app/db/prisma";
import ShowDetailSlider from "@/components/ShowDetailSlider";
import TitleListForm from "@/components/TitleListForm";
import { getShowPageData } from "@/lib/getMovies";
import getImagePath from "@/lib/getImagePath";
import { logger } from "@/lib/logger";
import { getTitlePath, MediaType, slugifyTitle } from "@/lib/routes";
import { isWatchStatus } from "@/lib/watchlist";
import { ShowCredits, ShowDetails } from "@/typings";

type PageProps = { params: Promise<{ id: string[] }> };

function parseParams(id: string[]) {
  const [mediaType, slug, showId] = id;
  if (
    id.length !== 3 ||
    (mediaType !== "movie" && mediaType !== "tv") ||
    !showId ||
    !/^\d+$/.test(showId)
  ) {
    return null;
  }
  return { mediaType: mediaType as MediaType, slug: slug ?? "", showId };
}

/** One canonical URL per title, e.g. /title/movie/spider-man-homecoming/315635 */
function redirectToCanonicalSlug(mediaType: MediaType, slug: string, showId: string, title: string) {
  let requestedSlug = slug;
  try {
    requestedSlug = decodeURIComponent(slug);
  } catch {
    // malformed escape: keep the raw value, which will not match
  }
  if (requestedSlug !== slugifyTitle(title)) {
    permanentRedirect(getTitlePath(mediaType, title, showId));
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

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const parsed = parseParams((await params).id);
  if (!parsed) notFound();
  const pageData = await loadShow(parsed.mediaType, parsed.showId);
  if (!pageData) notFound();

  const { details } = pageData;
  const title = details.title || details.name || "Untitled";
  // Metadata resolves before streaming starts for crawlers, so redirecting
  // here gives search engines a real 308 (browsers get the same redirect).
  redirectToCanonicalSlug(parsed.mediaType, parsed.slug, parsed.showId, title);
  const year = (details.release_date || details.first_air_date)?.slice(0, 4);
  const heading = year ? `${title} (${year})` : title;
  const description =
    details.overview?.slice(0, 200) ||
    `Track ${title} on MY TV LIST: rate it, log your progress, and discuss it with the community.`;
  const canonical = getTitlePath(parsed.mediaType, title, parsed.showId);
  const images = details.poster_path ? [getImagePath(details.poster_path, false, "w500")] : undefined;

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

function getPeople(credits: ShowCredits, jobs: string[]) {
  return credits.crew
    .filter((person) => jobs.includes(person.job))
    .map((person) => person.name)
    .filter((name, index, people) => people.indexOf(name) === index);
}

export default async function TitlePage({ params }: PageProps) {
  const parsed = parseParams((await params).id);
  if (!parsed) notFound();
  const { mediaType, slug, showId } = parsed;

  // A TMDB failure means "not found"; an auth/DB failure must not masquerade as a 404.
  const [pageData, { userId }] = await Promise.all([loadShow(mediaType, showId), auth()]);
  if (!pageData) notFound();

  const data: ShowDetails = pageData.details;
  const title = data.title || data.name || "Untitled";

  redirectToCanonicalSlug(mediaType, slug, showId, title);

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
  const directors = getPeople(pageData.credits, ["Director"]);
  const writers = getPeople(pageData.credits, ["Screenplay", "Story", "Writer"]);
  const creators = data.created_by?.map((person) => person.name) ?? [];
  const runtime = formatRuntime(data.runtime);
  const typeLabel = mediaType === "movie" ? "Movie" : "TV Series";

  return (
    <main className="min-h-screen bg-background pb-20">
      <section className="relative overflow-hidden pt-[72px]">
        <div className="absolute inset-x-0 top-0 h-[700px] sm:h-[720px] md:h-[560px] lg:h-[620px]">
          <Image
            src={getImagePath(data.backdrop_path, false, "w1280")}
            alt=""
            fill
            priority
            className="object-cover object-center opacity-45"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,hsl(var(--background))_4%,hsl(var(--background)/0.82)_40%,hsl(var(--background)/0.2)_100%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(0deg,hsl(var(--background))_5%,transparent_72%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_0%,hsl(var(--background)/0.22)_42%,hsl(var(--background))_92%)] md:hidden" />
        </div>

        <div className="relative mx-auto max-w-[1440px] px-4 pb-16 pt-6 sm:px-6 sm:pb-20 sm:pt-7 lg:px-10">
          <Link
            href="/"
            className="mb-8 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:mb-10"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to discovery
          </Link>

          <div className="grid grid-cols-[112px_minmax(0,1fr)] items-start gap-x-4 gap-y-5 sm:grid-cols-[132px_minmax(0,1fr)] sm:gap-x-5 md:items-end md:gap-y-6 md:grid-cols-[220px_minmax(0,1fr)] lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12">
            <div className="row-span-1 md:row-span-4">
              <div className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl border border-white/15 bg-card shadow-2xl shadow-black/30">
                <Image
                  src={getImagePath(data.poster_path)}
                  alt={`${title} poster`}
                  fill
                  priority
                  className="object-cover"
                  sizes="(min-width: 1024px) 260px, (min-width: 768px) 220px, 132px"
                />
              </div>
            </div>

            <div className="min-w-0 max-w-3xl">
              <div className="mb-3 flex flex-wrap items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-primary sm:mb-4 sm:text-xs sm:tracking-[0.22em]">
                {mediaType === "movie" ? <Film className="h-3.5 w-3.5" /> : <Tv className="h-3.5 w-3.5" />}
                {typeLabel}
                <span className="h-1 w-1 rounded-full bg-primary/70" />
                Details
              </div>
              <h1 className="font-display text-2xl font-extrabold leading-[0.98] tracking-[-0.04em] text-foreground sm:text-4xl md:text-6xl lg:text-7xl">
                {title}
              </h1>
              {data.tagline && <p className="mt-3 text-sm leading-5 italic text-muted-foreground sm:mt-4 sm:text-base sm:leading-normal">{data.tagline}</p>}
            </div>

            <div className="col-span-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold text-muted-foreground sm:gap-x-5 md:col-span-1">
                {releaseDate && (
                  <span className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-primary" />
                    {dayjs(releaseDate).format("MMM D, YYYY")}
                  </span>
                )}
                {runtime && (
                  <span className="flex items-center gap-2">
                    <Clock3 className="h-4 w-4 text-primary" />
                    {runtime}
                  </span>
                )}
                <span className="flex items-center gap-2 text-primary">
                  <Star className="h-4 w-4 fill-current" />
                  {data.vote_average.toFixed(1)}
                  <span className="text-muted-foreground">({data.vote_count.toLocaleString()})</span>
                </span>
            </div>

            <p className="col-span-2 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base md:col-span-1">
              {data.overview || "No overview is available for this title yet."}
            </p>

            <div className="col-span-2 flex w-full items-center md:col-span-1 sm:w-auto">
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
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 border-y border-border/70 py-6 text-sm lg:grid-cols-4 lg:gap-4">
          <InfoItem label="Status" value={data.status || "Unknown"} />
          <InfoItem label={mediaType === "movie" ? "Runtime" : "Episodes"} value={runtime || data.number_of_episodes?.toString() || "Unknown"} />
          <InfoItem label="Genres" value={data.genres.map((genre) => genre.name).join(" · ") || "Unknown"} />
          <InfoItem
            label={mediaType === "movie" ? "Director" : "Creator"}
            value={(mediaType === "movie" ? directors : creators).join(" · ") || "Unknown"}
          />
        </div>

        {(writers.length > 0 || (mediaType === "tv" && creators.length > 0)) && (
          <div className="flex flex-wrap gap-x-8 gap-y-2 border-b border-border/70 py-5 text-xs leading-6 text-muted-foreground sm:text-sm">
            {writers.length > 0 && <span><strong className="text-foreground">Written by:</strong> {writers.join(" · ")}</span>}
            {mediaType === "tv" && creators.length > 0 && <span><strong className="text-foreground">Created by:</strong> {creators.join(" · ")}</span>}
          </div>
        )}

        <div className="pt-8 sm:pt-10">
          <ShowDetailSlider rowID={1} title="Top Cast" movies={pageData.credits.cast} likeBtn={false} />
          <ShowDetailSlider rowID={2} title="Similar titles" movies={pageData.similar.results} likeBtn={false} />
          <ShowDetailSlider rowID={3} title="You may also like" movies={pageData.recommendations.results} likeBtn={false} />
        </div>
      </section>
    </main>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="mb-1 text-[10px] font-extrabold uppercase tracking-[0.22em] text-primary">{label}</p>
      <p className="break-words font-semibold text-foreground/85">{value}</p>
    </div>
  );
}
