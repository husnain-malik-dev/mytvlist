import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import dayjs from "dayjs";
import { ArrowLeft, CalendarDays, Clock3, Film, Star, Tv } from "lucide-react";
import { currentUser } from "@clerk/nextjs/server";
import prisma from "../../db/prisma";
import ShowDetailSlider from "../../../components/ShowDetailSlider";
import TitleListForm from "@/components/TitleListForm";
import { getShowPageData } from "@/lib/getMovies";
import getImagePath from "@/lib/getImagePath";
import { MediaType } from "@/lib/routes";
import { ShowCredits, ShowDetails } from "../../../typings";

type PageProps = { params: { id: string[] } };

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
  const [mediaTypeParam, encodedTitle, showId] = params.id;
  if (
    params.id.length !== 3 ||
    (mediaTypeParam !== "movie" && mediaTypeParam !== "tv") ||
    !showId ||
    !/^\d+$/.test(showId)
  ) {
    notFound();
  }

  const mediaType = mediaTypeParam as MediaType;
  let pageData: Awaited<ReturnType<typeof getShowPageData>>;
  let user: Awaited<ReturnType<typeof currentUser>>;

  try {
    [pageData, user] = await Promise.all([
      getShowPageData(mediaType, showId),
      currentUser(),
    ]);
  } catch {
    notFound();
  }

  const data: ShowDetails = pageData.details;
  const title = data.title || data.name || decodeURIComponent(encodedTitle || "Untitled");
  const releaseDate = data.release_date || data.first_air_date;
  const userRating = user
    ? await prisma.userlist.findUnique({
        where: {
          userId_mediaType_showId: {
            userId: user.id,
            mediaType,
            showId,
          },
        },
      })
    : null;
  const directors = getPeople(pageData.credits, ["Director"]);
  const writers = getPeople(pageData.credits, ["Screenplay", "Story", "Writer"]);
  const creators = data.created_by?.map((person) => person.name) ?? [];
  const runtime = formatRuntime(data.runtime);
  const typeLabel = mediaType === "movie" ? "Movie" : "TV Series";

  return (
    <main className="min-h-screen bg-background pb-20">
      <section className="relative overflow-hidden pt-[72px]">
        <div className="absolute inset-x-0 top-0 h-[560px] sm:h-[620px]">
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
        </div>

        <div className="relative mx-auto max-w-[1440px] px-4 pb-14 pt-7 sm:px-6 sm:pb-20 lg:px-10">
          <Link
            href="/"
            className="mb-10 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to discovery
          </Link>

          <div className="grid items-end gap-8 md:grid-cols-[220px_minmax(0,1fr)] lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12">
            <div className="hidden md:block">
              <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-white/15 bg-card shadow-2xl shadow-black/30">
                <Image
                  src={getImagePath(data.poster_path)}
                  alt={`${title} poster`}
                  fill
                  priority
                  className="object-cover"
                  sizes="260px"
                />
              </div>
            </div>

            <div className="max-w-3xl">
              <div className="mb-4 flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-[0.22em] text-primary">
                {mediaType === "movie" ? <Film className="h-3.5 w-3.5" /> : <Tv className="h-3.5 w-3.5" />}
                {typeLabel}
                <span className="h-1 w-1 rounded-full bg-primary/70" />
                Details
              </div>
              <h1 className="font-display text-4xl font-extrabold leading-[0.98] tracking-[-0.04em] text-foreground sm:text-6xl lg:text-7xl">
                {title}
              </h1>
              {data.tagline && <p className="mt-4 text-base italic text-muted-foreground">{data.tagline}</p>}

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm font-semibold text-muted-foreground">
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

              <p className="mt-6 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
                {data.overview || "No overview is available for this title yet."}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <TitleListForm
                  mediaType={mediaType}
                  showId={showId}
                  currentRating={userRating?.showRating}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="grid gap-4 border-y border-border/70 py-6 text-sm md:grid-cols-2 lg:grid-cols-4">
          <InfoItem label="Status" value={data.status || "Unknown"} />
          <InfoItem label={mediaType === "movie" ? "Runtime" : "Episodes"} value={runtime || data.number_of_episodes?.toString() || "Unknown"} />
          <InfoItem label="Genres" value={data.genres.map((genre) => genre.name).join(" · ") || "Unknown"} />
          <InfoItem
            label={mediaType === "movie" ? "Director" : "Creator"}
            value={(mediaType === "movie" ? directors : creators).join(" · ") || "Unknown"}
          />
        </div>

        {(writers.length > 0 || (mediaType === "tv" && creators.length > 0)) && (
          <div className="flex flex-wrap gap-x-8 gap-y-2 border-b border-border/70 py-5 text-sm text-muted-foreground">
            {writers.length > 0 && <span><strong className="text-foreground">Written by:</strong> {writers.join(" · ")}</span>}
            {mediaType === "tv" && creators.length > 0 && <span><strong className="text-foreground">Created by:</strong> {creators.join(" · ")}</span>}
          </div>
        )}

        <div className="pt-8">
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
      <p className="font-semibold text-foreground/85">{value}</p>
    </div>
  );
}
