import type { Metadata } from "next";
import {
  ContentCallout,
  ContentList,
  ContentSection,
  StaticPageShell,
} from "@/components/StaticPageShell";
import { getSupportEmail } from "@/lib/env";

export const metadata: Metadata = {
  title: "Terms of Use | MY TV LIST",
  description:
    "Read the MY TV LIST terms governing accounts, watchlists, forum discussions, user content, and third-party catalog data.",
};

export default function TermsOfUsePage() {
  const supportEmail = getSupportEmail();
  return (
    <StaticPageShell
      eyebrow="The fine print"
      title="Terms of Use"
      description="The ground rules for using MY TV LIST, from saving a title to joining a forum discussion. We have kept them readable on purpose."
      lastUpdated="August 12, 2026"
    >
      <div className="space-y-10">
        <ContentSection title="1. Using MY TV LIST">
          <p>
            MY TV LIST is a service for discovering movies and TV shows,
            keeping a personal watchlist, recording ratings, and taking part
            in community discussions. These Terms of Use apply to the website,
            its pages, and the features available through it (together, the
            &quot;Service&quot;).
          </p>
          <p>
            By accessing or using the Service, you agree to these Terms and our
            <a href="/privacy-policy"> Privacy Policy</a>. If you do not agree
            with them, please do not use the Service. If you use MY TV LIST on
            behalf of another person or organization, you confirm that you are
            authorized to accept these Terms for them.
          </p>
        </ContentSection>

        <ContentSection title="2. Accounts and access">
          <p>
            You can browse much of the catalog without an account. An account
            is required for features such as saving titles, rating titles, and
            creating or replying to forum discussions. Account sign-in and
            user management are provided by Clerk, an independent identity
            service.
          </p>
          <ContentList>
            <li>Keep the information on your account accurate and current.</li>
            <li>Keep your sign-in details and devices secure.</li>
            <li>Do not share access to an account or use another person&apos;s account without permission.</li>
            <li>Tell us promptly if you believe your account has been used without authorization.</li>
          </ContentList>
          <p>
            You are responsible for activity carried out through your account,
            except where that responsibility cannot legally be assigned to you.
            We may limit, suspend, or end access when necessary to protect the
            Service, other members, or the public.
          </p>
        </ContentSection>

        <ContentSection title="3. Watchlists, ratings, and catalog information">
          <p>
            Your watchlist is a personal collection of titles you choose to
            save. You may update or remove a saved title at any time. Profile
            watchlists are designed to be viewable through their profile URL,
            so do not save or rate anything you would not want associated with
            that public profile.
          </p>
          <p>
            Movie and TV metadata, images, genres, credits, and ratings may be
            supplied by third-party catalog providers. Availability, titles,
            artwork, release details, and scores can change without notice.
            We do not promise that catalog information will always be complete,
            current, or error-free, and a listing is not an endorsement of a
            title or its content.
          </p>
        </ContentSection>

        <ContentSection title="4. Community rules">
          <p>
            The forums work best when people can disagree about a story without
            making the space hostile. When you post or comment, you agree to
            keep your contribution lawful, relevant, and respectful.
          </p>
          <ContentList>
            <li>Do not harass, threaten, impersonate, or deliberately expose another person&apos;s private information.</li>
            <li>Do not post hate speech, sexual exploitation, graphic abuse, malware, scams, or instructions for wrongdoing.</li>
            <li>Do not upload or link to material that infringes copyright, trademark, privacy, publicity, or other rights.</li>
            <li>Do not use the forums for spam, deceptive promotion, scraping, or automated activity that burdens the Service.</li>
            <li>Use spoiler warnings and titles that accurately describe the discussion.</li>
          </ContentList>
          <p>
            We do not pre-screen every post or comment. We may remove content,
            restrict a feature, or suspend an account when we reasonably believe
            it violates these Terms, creates risk, or harms the community. We
            may also preserve information when required to investigate abuse or
            comply with a legal obligation.
          </p>
        </ContentSection>

        <ContentSection title="5. Your content">
          <p>
            You keep any rights you have in text, images, and other material
            that you submit. By posting or uploading it to the Service, you
            give MY TV LIST a worldwide, non-exclusive, royalty-free license to
            host, store, reproduce, format, display, and distribute that
            material as needed to operate, secure, and improve the Service.
            This license ends for content when it is removed, except for
            reasonable backups, legal records, or copies that other members
            have already viewed or saved.
          </p>
          <p>
            Only submit content that you have the right to share. You are
            responsible for your contributions, including their accuracy and
            their effect on other people. Forum posts and comments can remain
            visible as community records; if an account is deleted, its
            association with community content may be removed while the
            content itself remains.
          </p>
        </ContentSection>

        <ContentSection title="6. Third-party services and content">
          <p>
            MY TV LIST relies on independent services for authentication,
            catalog data, image delivery, file uploads, hosting, and related
            infrastructure. Those services may have their own terms and
            privacy policies. We are not responsible for a third party&apos;s
            products, availability, or content.
          </p>
          <ContentCallout>
            This product uses the <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB API</a> but is not endorsed or certified by TMDB.
          </ContentCallout>
        </ContentSection>

        <ContentSection title="7. Availability and changes">
          <p>
            We are building MY TV LIST as an evolving service. Features,
            catalog connections, forum tools, and page content may change or
            be unavailable from time to time. We may pause or discontinue part
            of the Service, with or without notice where permitted by law.
          </p>
          <p>
            We may update these Terms when the Service or the law changes. The
            revised version will be posted on this page with a new update date.
            Continuing to use the Service after an update means you accept the
            revised Terms, except where applicable law requires a different
            form of notice or consent.
          </p>
        </ContentSection>

        <ContentSection title="8. Disclaimers and limits">
          <p>
            To the maximum extent permitted by law, the Service is provided on
            an &quot;as available&quot; basis. We do not guarantee uninterrupted access,
            perfect catalog data, preservation of your content, or that the
            Service will meet every preference or expectation.
          </p>
          <p>
            Nothing in these Terms excludes or limits a right, remedy, or
            liability that cannot legally be excluded or limited. Subject to
            that protection, MY TV LIST will not be responsible for indirect,
            incidental, special, consequential, or lost-profit losses arising
            from use of, or inability to use, the Service.
          </p>
        </ContentSection>

        <ContentSection title="9. Questions">
          <p>
            If you have a question about these Terms or a problem with the
            Service, email <a href={`mailto:${supportEmail}`}>{supportEmail}</a>. Please include enough detail for the issue to be found
            without sending passwords or other sensitive information.
          </p>
        </ContentSection>
      </div>
    </StaticPageShell>
  );
}
