import Link from "next/link";
import { ArrowRight, MessageSquareText } from "lucide-react";
import ListSortMenu from "@/components/ListSortMenu";
import InfiniteReviewList from "@/components/reviews/InfiniteReviewList";
import RatingSummary from "@/components/reviews/RatingSummary";
import ReviewCard from "@/components/reviews/ReviewCard";
import ReviewComposer from "@/components/reviews/ReviewComposer";
import { logger } from "@/lib/logger";
import { getRatingSummary, getTitleReviews } from "@/lib/review-data";
import {
  REVIEW_PREVIEW_COUNT,
  REVIEW_SORT_LABELS,
  REVIEW_SORTS,
  REVIEWS_PAGE_SIZE,
  type ReviewSort,
} from "@/lib/reviews";
import type { MediaType } from "@/lib/routes";

type ReviewSectionProps = {
  mediaType: MediaType;
  showId: string;
  title: string;
  /** Canonical title page path, e.g. /title/tv/broadchurch/1427 */
  titlePath: string;
  viewerId: string | null;
  viewerRating: number | null;
  viewerOnList: boolean;
  sort: ReviewSort;
  /** "preview" on the title page, "full" on the all-reviews page. */
  mode: "preview" | "full";
  /** schema.org type for the aggregate-rating structured data. */
  schemaType: "Movie" | "TVSeries";
};

/** Search engines show a rating only when there are enough of them. */
const MIN_RATINGS_FOR_SCHEMA = 3;

export default async function ReviewSection({
  mediaType,
  showId,
  title,
  titlePath,
  viewerId,
  viewerRating,
  viewerOnList,
  sort,
  mode,
  schemaType,
}: ReviewSectionProps) {
  const pageSize = mode === "preview" ? REVIEW_PREVIEW_COUNT : REVIEWS_PAGE_SIZE;
  let data: Awaited<ReturnType<typeof getTitleReviews>>;
  let summary: Awaited<ReturnType<typeof getRatingSummary>>;
  try {
    [data, summary] = await Promise.all([
      getTitleReviews({ mediaType, showId, sort, page: 1, pageSize, viewerId }),
      getRatingSummary(mediaType, showId),
    ]);
  } catch (error) {
    logger.error("reviews_load_failed", error, { mediaType, showId });
    return (
      <section id="reviews" className="mt-16 scroll-mt-24">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">Reviews</h2>
        <p className="mt-3 text-sm text-muted-foreground">Reviews couldn&apos;t be loaded right now. Please try again shortly.</p>
      </section>
    );
  }

  const reviewsPath = `${titlePath}/reviews`;
  const basePath = mode === "preview" ? titlePath : reviewsPath;
  const hrefFor = (nextSort: ReviewSort) =>
    `${basePath}${nextSort === "top" ? "" : `?sort=${nextSort}`}${mode === "preview" ? "#reviews" : ""}`;
  const isSignedIn = Boolean(viewerId);
  const hasMore = mode === "preview" && data.listTotal > data.reviews.length;
  const structuredData =
    mode === "preview" && summary.count >= MIN_RATINGS_FOR_SCHEMA && summary.average !== null
      ? JSON.stringify({
          "@context": "https://schema.org",
          "@type": schemaType,
          name: title,
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: summary.average,
            bestRating: 10,
            worstRating: 1,
            ratingCount: summary.count,
            reviewCount: data.total,
          },
        }).replace(/</g, "\\u003c")
      : null;

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="mt-16 scroll-mt-24">
      {structuredData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />}
      <div className="flex flex-col gap-6 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="reviews-heading" className="text-xl font-semibold tracking-[-0.02em] text-foreground">
            {mode === "full" ? `Reviews of ${title}` : "Reviews"}
            <span className="ml-2 font-mono text-[13px] font-normal text-muted-foreground">{data.total}</span>
          </h2>
          <div className="mt-4">
            <RatingSummary summary={summary} />
          </div>
        </div>
        {!data.ownReview && (
          <ReviewComposer
            mediaType={mediaType}
            showId={showId}
            title={title}
            isSignedIn={isSignedIn}
            currentRating={viewerRating}
            isOnList={viewerOnList}
          />
        )}
      </div>

      {data.ownReview && (
        <div className="mt-6">
          <ReviewCard review={data.ownReview} isSignedIn={isSignedIn} highlight />
        </div>
      )}

      {data.listTotal > 0 ? (
        <>
          <div className="mt-6 flex items-center justify-between gap-3">
            <p className="text-[13px] text-muted-foreground">
              {data.ownReview ? "From the community" : `${data.listTotal} ${data.listTotal === 1 ? "review" : "reviews"}`}
            </p>
            <ListSortMenu
              current={sort}
              options={REVIEW_SORTS.map((value) => ({ value, label: REVIEW_SORT_LABELS[value], href: hrefFor(value) }))}
            />
          </div>
          <div className="mt-3">
            {mode === "full" ? (
              // Keyed by sort so changing the sort starts again from page 1.
              <InfiniteReviewList
                key={sort}
                mediaType={mediaType}
                showId={showId}
                sort={sort}
                initialReviews={data.reviews}
                initialHasMore={data.listTotal > data.reviews.length}
                total={data.listTotal}
                isSignedIn={isSignedIn}
              />
            ) : (
              <div className="space-y-3">
                {data.reviews.map((review) => (
                  <ReviewCard key={review.id} review={review} isSignedIn={isSignedIn} />
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        !data.ownReview && (
          <div className="py-12 text-center">
            <MessageSquareText className="mx-auto h-6 w-6 text-muted-foreground" aria-hidden="true" />
            <p className="mt-3 text-[15px] text-foreground">No reviews yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Be the first to share what you thought of {title}.</p>
          </div>
        )
      )}

      {hasMore && (
        <Link
          href={sort === "top" ? reviewsPath : `${reviewsPath}?sort=${sort}`}
          className="mt-6 inline-flex h-10 items-center gap-2 rounded-full border border-border px-5 text-sm text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary"
        >
          See all {data.total} reviews
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}

    </section>
  );
}
