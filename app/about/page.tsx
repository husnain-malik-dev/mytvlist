import type { Metadata } from "next";
import Link from "next/link";
import {
  ContentCallout,
  ContentList,
  ContentSection,
  StaticPageShell,
} from "@/components/StaticPageShell";

export const metadata: Metadata = {
  title: "About MY TV LIST | Movie and TV Discovery",
  description:
    "Learn how MY TV LIST helps you discover movies and TV shows, build a personal watchlist, and join thoughtful community discussions.",
};

export default function AboutPage() {
  return (
    <StaticPageShell
      eyebrow="About the project"
      title="A calmer way to choose what to watch"
      description="MY TV LIST brings discovery, a personal watchlist, and conversation into one focused place for movie and TV fans."
    >
      <div className="space-y-10">
        <ContentSection title="Made for the moment before play">
          <p>
            There is a particular kind of frustration in having too many
            choices and no clear next one. MY TV LIST is built for that moment:
            a place to look around, save the titles that catch your attention,
            and return to a list that reflects your taste instead of an
            algorithm&apos;s idea of you.
          </p>
          <p>
            The service is intentionally simple. Find a movie or TV show,
            learn a little more about it, decide whether it belongs on your
            list, and move on. The goal is not to keep you scrolling forever;
            it is to help you choose something worth watching.
          </p>
        </ContentSection>

        <ContentSection title="Three things you can do here">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-border/70 bg-card/45 p-5">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-primary">01 / Discover</p>
              <h3 className="mt-3 text-lg font-extrabold text-foreground">Find a good lead</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">Browse popular, trending, upcoming, and genre-based titles without losing the thread.</p>
            </div>
            <div className="rounded-2xl border border-border/70 bg-card/45 p-5">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-primary">02 / Keep</p>
              <h3 className="mt-3 text-lg font-extrabold text-foreground">Build your list</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">Save movies and series, add your own score, and keep the next few choices close.</p>
            </div>
            <div className="rounded-2xl border border-border/70 bg-card/45 p-5">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-primary">03 / Talk</p>
              <h3 className="mt-3 text-lg font-extrabold text-foreground">Compare notes</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">Join forum discussions when you want a recommendation, a debate, or a place to unpack an ending.</p>
            </div>
          </div>
        </ContentSection>

        <ContentSection title="How the catalog works">
          <p>
            MY TV LIST does not stream movies or TV shows. It presents catalog
            information so you can discover titles and decide what belongs on
            your list. Metadata and artwork are requested from third-party
            providers and can change as those providers update their records.
          </p>
          <ContentCallout>
            This product uses the <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB API</a> but is not endorsed or certified by TMDB.
          </ContentCallout>
        </ContentSection>

        <ContentSection title="A community with room for different opinions">
          <p>
            Movies and shows are better when people can talk about them without
            turning every conversation into a contest. The forums are for real
            discussion: praise, criticism, questions, theories, and the
            occasional strong opinion about a finale.
          </p>
          <ContentList>
            <li>Be specific enough to be useful and considerate enough to be welcome.</li>
            <li>Use spoiler warnings when the surprise is part of the experience.</li>
            <li>Remember that a person is on the other side of the username.</li>
          </ContentList>
        </ContentSection>

        <ContentSection title="Start with a title">
          <p>
            The fastest way to understand MY TV LIST is to use it for the next
            movie or series you are considering. Browse the home page, search a
            title, or explore a genre and let your list grow at its own pace.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/"
              className="inline-flex items-center rounded-full bg-primary px-5 py-3 text-xs font-extrabold text-primary-foreground shadow-lg shadow-primary/15 transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Start discovering
            </Link>
            <Link
              href="/forums"
              className="inline-flex items-center rounded-full border border-border px-5 py-3 text-xs font-extrabold text-foreground transition hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Visit the forums
            </Link>
          </div>
        </ContentSection>
      </div>
    </StaticPageShell>
  );
}
