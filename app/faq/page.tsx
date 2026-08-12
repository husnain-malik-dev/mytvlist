import type { Metadata } from "next";
import {
  ContentSection,
  StaticPageShell,
} from "@/components/StaticPageShell";
import { getSupportEmail } from "@/lib/env";

export const metadata: Metadata = {
  title: "FAQ | MY TV LIST",
  description:
    "Find answers about MY TV LIST accounts, watchlists, movie and TV data, public profiles, forum discussions, and privacy.",
};

const faqItems = [
  {
    question: "What is MY TV LIST?",
    answer:
      "MY TV LIST is a movie and TV discovery service. You can browse catalog information, search for titles, save movies and series to a personal watchlist, record your own ratings, and join forum discussions.",
  },
  {
    question: "Do I need an account to browse?",
    answer:
      "No. You can browse the home page, search titles, explore genres, and read public discussions without signing in. An account is required to save titles, rate them, create forum posts, or add comments.",
  },
  {
    question: "How do I save a movie or TV show?",
    answer:
      "Open a title's details page, sign in, choose a rating, and save it to your list. The title will then appear on your watchlist profile, where you can review or remove it later.",
  },
  {
    question: "Can other people see my watchlist?",
    answer:
      "Yes. Watchlist profiles are designed to be viewable through a profile URL. Treat saved titles, ratings, username, and profile image as public profile information.",
  },
  {
    question: "Where does the movie and TV information come from?",
    answer:
      "Catalog details, artwork, genres, credits, and related ratings are requested from The Movie Database (TMDB). Information can change or be unavailable when the upstream catalog changes. MY TV LIST is not endorsed or certified by TMDB.",
  },
  {
    question: "Is MY TV LIST a streaming service?",
    answer:
      "No. MY TV LIST helps you discover and organize titles, but it does not stream movies or TV shows and does not promise that a title is available on a particular streaming platform.",
  },
  {
    question: "How do the forums work?",
    answer:
      "Signed-in members can create a discussion, write text, upload an image, and reply to existing posts. Forum contributions are public community content, so do not include passwords, private contact details, or other sensitive information.",
  },
  {
    question: "Can I change or remove a rating?",
    answer:
      "Yes. Return to the title details page to update the rating for a saved title. You can remove the title from your watchlist from the watchlist controls.",
  },
  {
    question: "Why is a title, poster, or score missing?",
    answer:
      "MY TV LIST depends on third-party catalog data and image delivery. A title may be missing, incomplete, or temporarily unavailable when that provider changes, limits, or cannot return the requested record.",
  },
  {
    question: "How does MY TV LIST handle my information?",
    answer:
      "The Service uses account details to provide sign-in, stores watchlist and forum data to provide those features, and uses catalog providers to return discovery results. Read the Privacy Policy for the full explanation of collection, use, retention, and privacy rights.",
  },
];

export default function FAQPage() {
  const supportEmail = getSupportEmail();
  const faqStructuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <StaticPageShell
      eyebrow="Need to know"
      title="Frequently asked questions"
      description="Straight answers about discovery, watchlists, public profiles, forum discussions, and the data behind MY TV LIST."
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqStructuredData) }}
      />

      <div className="space-y-10">
        <ContentSection title="The essentials">
          <div className="space-y-3">
            {faqItems.map((item) => (
              <details
                key={item.question}
                className="group rounded-2xl border border-border/70 bg-card/35 px-5 py-4 open:bg-card/60"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-sm font-extrabold text-foreground marker:hidden [&::-webkit-details-marker]:hidden">
                  {item.question}
                  <span className="text-xl font-normal leading-none text-primary transition-transform group-open:rotate-45" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p className="mt-4 max-w-2xl border-t border-border/70 pt-4 text-sm leading-7 text-muted-foreground">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </ContentSection>

        <ContentSection title="Still stuck?"><p>For account or privacy questions, email <a href={`mailto:${supportEmail}`}>{supportEmail}</a>. For a discussion about a title, the forums are the best place to compare notes with other members.</p></ContentSection>
      </div>
    </StaticPageShell>
  );
}
