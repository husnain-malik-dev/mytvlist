import Image from "next/image";
import Link from "next/link";
import dayjs from "dayjs";
import { Star } from "lucide-react";
import { ForumReportDialog } from "@/components/ForumReportDialog";
import ReviewBody from "@/components/reviews/ReviewBody";
import ReviewComposer from "@/components/reviews/ReviewComposer";
import ReviewLikeButton from "@/components/reviews/ReviewLikeButton";
import getImagePath from "@/lib/getImagePath";
import type { ReviewView } from "@/lib/review-data";
import { getTitlePath } from "@/lib/routes";
import { cn } from "@/lib/utils";

type ReviewCardProps = {
  review: ReviewView;
  isSignedIn: boolean;
  /** On profile pages: show which title the review is about. */
  showTitle?: boolean;
  highlight?: boolean;
};

export function ReviewRating({ rating }: { rating: number | null }) {
  if (!rating) return null;
  return (
    <span className="inline-flex items-center gap-1 font-mono text-xs text-rating" aria-label={`Rated ${rating} out of 10`}>
      <Star className="h-3 w-3 fill-current" aria-hidden="true" />
      {rating}
      <span className="text-muted-foreground">/10</span>
    </span>
  );
}

export default function ReviewCard({ review, isSignedIn, showTitle = false, highlight = false }: ReviewCardProps) {
  const titleHref = review.title ? getTitlePath(review.mediaType, review.title, review.showId) : null;
  const date = dayjs(review.createdAt);
  const author = (
    <span className="flex min-w-0 items-center gap-2.5">
      <span className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-xs font-medium text-muted-foreground ring-1 ring-border">
        {review.author.imageUrl ? (
          <Image src={review.author.imageUrl} alt="" fill sizes="32px" className="object-cover" />
        ) : (
          review.author.name.slice(0, 1).toUpperCase()
        )}
      </span>
      <span className="truncate text-sm font-medium text-foreground">{review.isOwn ? "Your review" : review.author.name}</span>
    </span>
  );

  return (
    <article
      id={`review-${review.id}`}
      className={cn(
        "min-w-0 rounded-2xl border bg-card/40 p-4 sm:p-5",
        highlight ? "border-signal/30" : "border-border/70",
      )}
    >
      {showTitle && review.title && titleHref && (
        <Link href={titleHref} className="mb-4 flex items-center gap-3 border-b border-border/60 pb-4">
          <span className="relative aspect-[2/3] w-10 shrink-0 overflow-hidden rounded-md bg-secondary">
            {review.posterPath && (
              <Image src={getImagePath(review.posterPath, false, "w92")} alt="" fill sizes="40px" className="object-cover" />
            )}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-medium text-foreground hover:underline hover:underline-offset-4">{review.title}</span>
            <span className="text-xs text-muted-foreground">{review.mediaType === "movie" ? "Movie" : "Series"}</span>
          </span>
        </Link>
      )}

      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {!showTitle && review.author.profileHref && !review.isOwn ? (
          <Link href={review.author.profileHref} className="min-w-0 rounded-full hover:opacity-85">
            {author}
          </Link>
        ) : showTitle ? null : (
          author
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <ReviewRating rating={review.rating} />
          {review.badge && <span className="rounded-full border border-border px-2 py-0.5">{review.badge}</span>}
          <time dateTime={date.toISOString()}>{date.format("MMM D, YYYY")}</time>
          {review.editedAt && <span title={`Edited ${dayjs(review.editedAt).format("MMM D, YYYY")}`}>· edited</span>}
        </div>
      </header>

      <ReviewBody body={review.body} containsSpoilers={review.containsSpoilers} />

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <ReviewLikeButton
          reviewId={review.id}
          initialLiked={review.likedByViewer}
          initialCount={review.likeCount}
          isOwn={review.isOwn}
          isSignedIn={isSignedIn}
        />
        {review.isOwn ? (
          <ReviewComposer
            variant="subtle"
            mediaType={review.mediaType}
            showId={review.showId}
            title={review.title || "this title"}
            isSignedIn={isSignedIn}
            existing={{ id: review.id, body: review.body, containsSpoilers: review.containsSpoilers }}
            currentRating={review.rating}
            isOnList
          />
        ) : (
          <ForumReportDialog target="review" targetId={review.id} />
        )}
      </footer>
    </article>
  );
}
