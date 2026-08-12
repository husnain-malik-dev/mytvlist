import type { Metadata } from "next";
import {
  ContentCallout,
  ContentList,
  ContentSection,
  StaticPageShell,
} from "@/components/StaticPageShell";
import { getSupportEmail } from "@/lib/env";

export const metadata: Metadata = {
  title: "Privacy Policy | MY TV LIST",
  description:
    "Learn what information MY TV LIST collects, why it is used, which providers support the service, and how to make a privacy request.",
};

export default function PrivacyPolicyPage() {
  const supportEmail = getSupportEmail();
  return (
    <StaticPageShell
      eyebrow="Your information"
      title="Privacy Policy"
      description="A plain-language explanation of how MY TV LIST handles account details, watchlists, forum contributions, uploads, and catalog searches."
      lastUpdated="August 12, 2026"
    >
      <div className="space-y-10">
        <ContentSection title="1. The short version">
          <p>
            MY TV LIST uses information to let you sign in, manage a
            watchlist, participate in discussions, keep the Service secure, and
            return movie and TV information you ask to see. We do not build the
            Service around selling personal information or behavioral
            advertising.
          </p>
          <p>
            This notice describes the current application. It is written to
            match the data the app actually uses today; if a new feature
            changes what we collect or why we use it, this page should be
            updated before that feature is introduced.
          </p>
        </ContentSection>

        <ContentSection title="2. Information we collect">
          <p>Depending on how you use the Service, we may handle the following:</p>
          <ContentList>
            <li>
              <strong className="text-foreground">Account details:</strong> an account identifier, email address, username, and profile image supplied through the Clerk sign-in flow.
            </li>
            <li>
              <strong className="text-foreground">Watchlist activity:</strong> the movie or TV show identifier you save, its media type, and the rating you choose.
            </li>
            <li>
              <strong className="text-foreground">Community content:</strong> forum titles, post text, comments, uploaded image URLs, and the dates associated with that content.
            </li>
            <li>
              <strong className="text-foreground">Discovery activity:</strong> search terms and title or genre requests needed to return catalog results. The application database does not create a search-history profile.
            </li>
            <li>
              <strong className="text-foreground">Technical information:</strong> session, security, device, browser, and request information that may be processed by the hosting, authentication, database, upload, or network providers that keep the Service running.
            </li>
          </ContentList>
          <p>
            Please do not put sensitive personal information in a forum post,
            comment, uploaded image, username, or public watchlist. Community
            pages may be visible to other visitors.
          </p>
        </ContentSection>

        <ContentSection title="3. How we use information">
          <p>We use information to:</p>
          <ContentList>
            <li>create and maintain your account and sign-in session;</li>
            <li>save, display, update, and remove your watchlist entries and ratings;</li>
            <li>publish forum posts and comments under the profile you choose to use;</li>
            <li>deliver search, genre, title, recommendation, image, and related catalog features;</li>
            <li>upload and display images attached to an approved community post;</li>
            <li>prevent abuse, troubleshoot failures, protect the Service, and enforce our Terms; and</li>
            <li>meet legal obligations or respond to valid legal process.</li>
          </ContentList>
          <p>
            Depending on where you live, the legal basis for this processing
            may include providing the Service you requested, our legitimate
            interests in security and administration, your consent where it is
            requested, and compliance with law.
          </p>
        </ContentSection>

        <ContentSection title="4. What is public">
          <p>
            A username, profile image, public profile, watchlist entries, forum
            post, or comment may be visible to other people when you choose to
            use those features. The watchlist page is designed to support public
            profile viewing, so treat it as a public collection rather than a
            private journal.
          </p>
          <p>
            Your email address and authentication credentials are not shown as
            part of a public profile. We do not ask you to publish them in a
            post or comment.
          </p>
        </ContentSection>

        <ContentSection title="5. Providers that support the Service">
          <p>
            We use specialist providers to operate parts of MY TV LIST. They
            receive only the information needed for the role they perform and
            may process it under their own terms and privacy notices.
          </p>
          <ContentList>
            <li><a href="https://clerk.com/legal/privacy" target="_blank" rel="noreferrer">Clerk</a> handles authentication and user management.</li>
            <li><a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB</a> supplies movie and TV catalog data and images requested by the Service.</li>
            <li><a href="https://uploadthing.com/info/privacy-policy" target="_blank" rel="noreferrer">UploadThing</a> supports image uploads used in forum posts.</li>
            <li>Hosting, database, content delivery, and security providers process information as needed to run the application.</li>
          </ContentList>
          <ContentCallout>
            This product uses the <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB API</a> but is not endorsed or certified by TMDB.
          </ContentCallout>
        </ContentSection>

        <ContentSection title="6. Cookies and similar technology">
          <p>
            The Service and its providers may use cookies or similar storage
            for sign-in, session continuity, security, and basic preferences.
            The app is not currently configured with a social-media feed or a
            behavioral advertising system. If non-essential analytics or
            marketing tools are added later, this notice should be updated and
            any consent or opt-out choice required by law should be provided.
          </p>
        </ContentSection>

        <ContentSection title="7. Retention and account deletion">
          <p>
            We keep account and watchlist information while it is needed to
            provide the Service, protect it, resolve disputes, maintain records,
            or comply with law. When an account is deleted, watchlist records
            are intended to be removed with the account. Forum posts and
            comments may remain as community records with their account link
            removed or limited, because deleting an individual identity does
            not always mean deleting a discussion other people rely on.
          </p>
          <p>
            Providers may keep limited backups, security logs, or records for
            their own legal and operational periods. Those periods are governed
            by their policies and contracts with the service operator.
          </p>
        </ContentSection>

        <ContentSection title="8. Your choices and privacy rights">
          <p>
            Depending on your location and the law that applies, you may have
            rights to access, correct, delete, restrict, object to, or receive a
            portable copy of personal information. You may also withdraw
            consent where processing relies on consent. These rights are not
            absolute; exceptions can apply for security, legal claims, or legal
            obligations.
          </p>
          <p>
            To make a request, email <a href={`mailto:${supportEmail}`}>{supportEmail}</a>. We may need to verify the request before
            changing account information. If you are not satisfied with our
            response, local law may give you the right to complain to a data
            protection or privacy regulator.
          </p>
        </ContentSection>

        <ContentSection title="9. Children">
          <p>
            MY TV LIST is not directed to children under 13, and we do not
            knowingly ask children under 13 to provide personal information. If
            you believe a child has provided personal information, contact the
            service operator so it can be reviewed and removed where required.
            A higher minimum age may apply where local law requires it.
          </p>
        </ContentSection>

        <ContentSection title="10. Security and international processing">
          <p>
            We use access controls and the security features provided by the
            application and its infrastructure. No online service can promise
            perfect security, so avoid sharing passwords or sensitive personal
            details in community content.
          </p>
          <p>
            The Service and its providers may process information in countries
            other than the one where you live. Where a law requires safeguards
            for an international transfer, the service operator should use an
            appropriate transfer mechanism or another lawful basis.
          </p>
        </ContentSection>

        <ContentSection title="11. Changes to this policy">
          <p>
            We may revise this Privacy Policy when the Service, our providers,
            or applicable law changes. The updated version will appear on this
            page with a new date. If a change is material, the service operator
            should provide any additional notice required by law.
          </p>
        </ContentSection>

        <ContentSection title="12. Contact">
          <p>
            For a privacy question or request, email <a href={`mailto:${supportEmail}`}>{supportEmail}</a>. Do not send
            a password, authentication code, or unnecessary sensitive
            information with a request.
          </p>
        </ContentSection>
      </div>
    </StaticPageShell>
  );
}
