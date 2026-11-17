"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { loadMoreReviews } from "@/app/actions";
import ReviewCard from "@/components/reviews/ReviewCard";
import type { ReviewView } from "@/lib/review-data";
import type { ReviewSort } from "@/lib/reviews";
import type { MediaType } from "@/lib/routes";

type InfiniteReviewListProps = {
  mediaType: MediaType;
  showId: string;
  sort: ReviewSort;
  /** First page, rendered on the server (works without JS and for crawlers). */
  initialReviews: ReviewView[];
  initialHasMore: boolean;
  total: number;
  isSignedIn: boolean;
};

type Status = "idle" | "loading" | "error" | "done";

/**
 * All reviews of a title, loading the next page as the reader nears the end.
 * A "Load more" button is always available as the accessible fallback.
 */
export default function InfiniteReviewList({
  mediaType,
  showId,
  sort,
  initialReviews,
  initialHasMore,
  total,
  isSignedIn,
}: InfiniteReviewListProps) {
  const [reviews, setReviews] = useState(initialReviews);
  const [status, setStatus] = useState<Status>(initialHasMore ? "idle" : "done");
  const [message, setMessage] = useState("");
  const nextPage = useRef(2);
  const loading = useRef(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const loadMore = useCallback(async () => {
    if (loading.current) return;
    loading.current = true;
    setStatus("loading");
    const formData = new FormData();
    formData.set("mediaType", mediaType);
    formData.set("showId", showId);
    formData.set("sort", sort);
    formData.set("page", String(nextPage.current));
    try {
      const result = await loadMoreReviews(formData);
      if (!result.ok) {
        setMessage(result.message);
        setStatus("error");
        return;
      }
      nextPage.current += 1;
      // Likes can reorder reviews between pages; never show one twice.
      setReviews((current) => {
        const seen = new Set(current.map((review) => review.id));
        return [...current, ...result.reviews.filter((review) => !seen.has(review.id))];
      });
      setStatus(result.hasMore && result.reviews.length > 0 ? "idle" : "done");
    } catch {
      setMessage("Couldn't load more reviews.");
      setStatus("error");
    } finally {
      loading.current = false;
    }
  }, [mediaType, showId, sort]);

  // Start loading a little before the reader reaches the bottom.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || status !== "idle" || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadMore();
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [status, loadMore]);

  return (
    <div>
      <div className="space-y-3">
        {reviews.map((review) => (
          <ReviewCard key={review.id} review={review} isSignedIn={isSignedIn} />
        ))}
        {status === "loading" &&
          Array.from({ length: 3 }, (_, index) => (
            <div key={index} aria-hidden="true" className="animate-pulse rounded-2xl border border-border/70 bg-card/40 p-5">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-full bg-secondary" />
                <div className="h-3 w-28 rounded bg-secondary" />
              </div>
              <div className="mt-4 space-y-2">
                <div className="h-3 w-full rounded bg-secondary" />
                <div className="h-3 w-11/12 rounded bg-secondary" />
                <div className="h-3 w-2/3 rounded bg-secondary" />
              </div>
            </div>
          ))}
      </div>

      <div ref={sentinelRef} aria-hidden="true" className="h-px" />

      <div className="mt-6 flex flex-col items-center gap-2 text-center" aria-live="polite">
        {status === "idle" && (
          <button
            type="button"
            onClick={() => void loadMore()}
            className="inline-flex h-10 items-center rounded-full border border-border px-5 text-sm text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary"
          >
            Load more reviews
          </button>
        )}
        {status === "loading" && (
          <p className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            Loading more reviews…
          </p>
        )}
        {status === "error" && (
          <p className="text-[13px] text-muted-foreground">
            {message}{" "}
            <button type="button" onClick={() => void loadMore()} className="text-foreground underline underline-offset-4">
              Try again
            </button>
          </p>
        )}
        {status === "done" && reviews.length > 0 && (
          <p className="text-[13px] text-muted-foreground">
            You&apos;ve reached the end · {total} {total === 1 ? "review" : "reviews"}
          </p>
        )}
      </div>
    </div>
  );
}
