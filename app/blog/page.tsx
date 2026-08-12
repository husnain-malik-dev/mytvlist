import type { Metadata } from "next";
import {
  ContentSection,
  StaticPageShell,
} from "@/components/StaticPageShell";

export const metadata: Metadata = {
  title: "The MY TV LIST Journal | Movie and TV Watchlist Ideas",
  description:
    "Practical notes on building a better movie and TV watchlist, finding your next story, and getting more from what you watch.",
};

export default function BlogPage() {
  return (
    <StaticPageShell
      eyebrow="The journal"
      title="Notes for better watching"
      description="Thoughts on choosing a movie, keeping a watchlist you will actually use, and making room for the stories that stay with you."
    >
      <div className="space-y-10">
        <ContentSection title="A list should help you decide">
          <p>
            A watchlist can be useful right up until it becomes a second
            inbox. The aim is not to collect every interesting title ever made.
            It is to keep a short, honest record of the things you might want
            to give your time to.
          </p>
          <p>
            That usually means saving a title for a reason: a director you
            trust, a premise that will not leave you alone, a recommendation
            from someone who knows your taste, or simply the right mood for
            tonight. The reason matters because it makes the list easier to
            return to later.
          </p>
        </ContentSection>

        <article className="border-t border-border/70 pt-8">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.25em] text-primary">Watching better / 01</p>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            How to build a watchlist you will actually use
          </h2>
          <div className="mt-4 space-y-4 text-sm leading-7 text-muted-foreground">
            <p>
              Start with a limit. Ten titles you genuinely want to see are
              more useful than a hundred titles you vaguely approved. When a
              new movie catches your eye, add it, then ask what it is replacing
              or when you might watch it. A little friction keeps the list
              connected to real life.
            </p>
            <p>
              Mix the obvious with the unexpected. Keep one easy choice for a
              tired evening, one longer film for a free afternoon, one series
              you are ready to commit to, and a few wild cards. Variety turns a
              list from a queue into a set of options.
            </p>
          </div>
        </article>

        <article className="border-t border-border/70 pt-8">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.25em] text-primary">Finding the next story / 02</p>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            What to do when everything looks the same
          </h2>
          <div className="mt-4 space-y-4 text-sm leading-7 text-muted-foreground">
            <p>
              When recommendations blur together, stop searching by score for
              a moment. Search by the feeling you want: tense, funny, strange,
              warm, slow, or completely absorbing. Then narrow the field by
              runtime, genre, or the people behind the project.
            </p>
            <p>
              Context helps more than another ranked list. A cast member you
              like, a filmmaker&apos;s earlier work, or a genre you have not tried
              in a while gives you a reason to press play. The best next choice
              is often not the most popular one; it is the one that fits the
              evening you actually have.
            </p>
          </div>
        </article>

        <article className="border-t border-border/70 pt-8">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.25em] text-primary">Long-form watching / 03</p>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Why a good TV watchlist needs an exit strategy
          </h2>
          <div className="mt-4 space-y-4 text-sm leading-7 text-muted-foreground">
            <p>
              Series ask for a different kind of commitment. Before saving one,
              look at the number of seasons and episodes, then be honest about
              whether you want a weekend project or a show you can live with for
              a month. The right answer depends on your time, not the show&apos;s
              reputation.
            </p>
            <p>
              You are also allowed to leave. If a series stops rewarding your
              attention, removing it is not a failure of taste. A watchlist is
              a tool for your time; it should make room for something better
              when the fit is no longer there.
            </p>
          </div>
        </article>

        <ContentSection title="More from the list">
          <p>
            New notes will live here as the site grows: practical ways to search
            better, conversations about the stories people keep returning to,
            and small guides for making a personal watchlist feel personal.
          </p>
        </ContentSection>
      </div>
    </StaticPageShell>
  );
}
