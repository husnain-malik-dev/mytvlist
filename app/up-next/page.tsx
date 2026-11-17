import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { RefreshCw, Tv } from "lucide-react";
import { getPrisma } from "@/app/db/prisma";
import {
  CaughtUpList,
  LaterList,
  NextEpisodeCard,
  ScheduleList,
  SectionHeading,
} from "@/components/UpNextSections";
import getImagePath from "@/lib/getImagePath";
import { isoDay } from "@/lib/episodes";
import { logger } from "@/lib/logger";
import { getTitlePath } from "@/lib/routes";
import { loadTitleSnapshots } from "@/lib/title-cache";
import { buildSnapshotRequests, buildUpNextView, SCHEDULE_WINDOW_DAYS, type TrackedTitle } from "@/lib/up-next";
import { isWatchStatus } from "@/lib/watchlist";

// Per-user and time-sensitive: never prerender or cache.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Up next",
  description: "Your next episodes, new seasons and what's airing soon from your list.",
  robots: { index: false, follow: false },
};

/**
 * Titles refreshed from TMDB per visit. Cloudflare Workers allow 50
 * subrequests per request on the free plan; each title can take two (details
 * + a season), leaving room for the database and auth.
 */
const FETCH_BUDGET = 14;

export default async function UpNextPage() {
  const { userId } = await auth();
  if (!userId) redirect(`/sign-in?redirect_url=${encodeURIComponent("/up-next")}`);

  const today = isoDay(new Date());

  const rows = await getPrisma().userlist.findMany({
    where: { userId, status: { not: "DROPPED" } },
    select: {
      mediaType: true,
      showId: true,
      status: true,
      episodesWatched: true,
      title: true,
      posterPath: true,
      releaseYear: true,
      updatedAt: true,
    },
  });

  const titles: TrackedTitle[] = rows.flatMap((row) =>
    (row.mediaType === "tv" || row.mediaType === "movie") && isWatchStatus(row.status)
      ? [{ ...row, mediaType: row.mediaType, status: row.status }]
      : [],
  );

  let snapshots = new Map();
  let pending = 0;
  try {
    ({ snapshots, pending } = await loadTitleSnapshots(buildSnapshotRequests(titles, today), {
      fetchBudget: FETCH_BUDGET,
    }));
  } catch (error) {
    logger.error("up_next_load_failed", error, { userId });
  }

  const view = buildUpNextView(titles, snapshots, today);
  const hasTv = titles.some((title) => title.mediaType === "tv");
  const isEmpty =
    view.continueWatching.length +
      view.newSeasons.length +
      view.schedule.length +
      view.later.length +
      view.caughtUp.length ===
    0;

  return (
    <main className="min-h-screen bg-background pb-24 pt-16">
      <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 pb-8 pt-10 sm:flex-row sm:items-end sm:justify-between sm:pb-10 sm:pt-20">
          <div>
            <h1 className="text-[28px] font-semibold tracking-[-0.03em] text-foreground sm:text-4xl">Up next</h1>
            <p className="mt-1 text-[15px] text-muted-foreground">
              Pick up where you left off, and see what&apos;s airing from your list.
            </p>
          </div>
        </header>

        {pending > 0 && (
          <p className="mb-8 flex flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-card/40 px-4 py-3 text-[13px] text-muted-foreground">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Still fetching episode info for {pending} {pending === 1 ? "title" : "titles"}.
            <Link href="/up-next" className="text-foreground underline-offset-4 hover:underline">
              Refresh
            </Link>
          </p>
        )}

        {isEmpty ? (
          <EmptyState hasTitles={titles.length > 0} hasTv={hasTv} />
        ) : (
          <div className="space-y-14">
            {view.continueWatching.length > 0 && (
              <section aria-labelledby="continue-heading">
                <SectionHeading
                  id="continue-heading"
                  title="Continue watching"
                  description="Your next episode of every show you're watching."
                  count={view.continueWatching.length}
                />
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {view.continueWatching.map((item) => (
                    <NextEpisodeCard key={item.showId} item={item} kind="continue" />
                  ))}
                </div>
              </section>
            )}

            {view.newSeasons.length > 0 && (
              <section aria-labelledby="returning-heading">
                <SectionHeading
                  id="returning-heading"
                  title="New episodes"
                  description="Shows you finished that are back with more."
                  count={view.newSeasons.length}
                />
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {view.newSeasons.map((item) => (
                    <NextEpisodeCard key={item.showId} item={item} kind="returning" />
                  ))}
                </div>
              </section>
            )}

            {view.schedule.length > 0 && (
              <section aria-labelledby="schedule-heading">
                <SectionHeading
                  id="schedule-heading"
                  title="Airing soon"
                  description={`New episodes and releases from your list in the next ${SCHEDULE_WINDOW_DAYS} days.`}
                />
                <ScheduleList items={view.schedule} today={today} />
              </section>
            )}

            {view.later.length > 0 && (
              <section aria-labelledby="later-heading">
                <SectionHeading
                  id="later-heading"
                  title="Coming later"
                  description="Announced season premieres and movie releases."
                />
                <LaterList items={view.later} today={today} />
              </section>
            )}

            {view.caughtUp.length > 0 && (
              <section aria-labelledby="caught-up-heading">
                <SectionHeading
                  id="caught-up-heading"
                  title="All caught up"
                  description="Shows you're watching with nothing new to see yet."
                  count={view.caughtUp.length}
                />
                <CaughtUpList items={view.caughtUp} />
              </section>
            )}
          </div>
        )}


      </div>
    </main>
  );
}

function EmptyState({ hasTitles, hasTv }: { hasTitles: boolean; hasTv: boolean }) {
  return (
    <div className="py-20 text-center">
      <Tv className="mx-auto h-6 w-6 text-muted-foreground" aria-hidden="true" />
      <h2 className="mt-4 text-lg font-medium text-foreground">
        {hasTitles ? "You're all caught up" : "Nothing up next yet"}
      </h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
        {hasTv
          ? "Set a show to Watching and log your episodes. Your next episode and new seasons will show up here."
          : "Add a show to your list and set it to Watching. Your next episode, new seasons and air dates will show up here."}
      </p>
      <Link
        href="/"
        className="mt-7 inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85"
      >
        Discover shows
      </Link>
    </div>
  );
}
