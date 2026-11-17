"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toggleReviewLike } from "@/app/actions";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

type ReviewLikeButtonProps = {
  reviewId: string;
  initialLiked: boolean;
  initialCount: number;
  /** Own reviews show the count but can't be liked. */
  isOwn: boolean;
  isSignedIn: boolean;
};

export default function ReviewLikeButton({ reviewId, initialLiked, initialCount, isOwn, isSignedIn }: ReviewLikeButtonProps) {
  const router = useRouter();
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [isPending, startTransition] = useTransition();
  const label = `${count} ${count === 1 ? "like" : "likes"}`;

  if (isOwn) {
    return (
      <span className="inline-flex h-8 items-center gap-1.5 px-1 text-xs text-muted-foreground">
        <Heart className="h-3.5 w-3.5" aria-hidden="true" />
        {label}
      </span>
    );
  }

  function toggle() {
    if (!isSignedIn) {
      router.push(`/sign-in?redirect_url=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    // Optimistic: flip now, reconcile with the server's count after.
    const previous = { liked, count };
    setLiked(!liked);
    setCount(count + (liked ? -1 : 1));
    const formData = new FormData();
    formData.set("reviewId", reviewId);
    startTransition(async () => {
      const result = await toggleReviewLike(formData);
      if (!result.ok) {
        setLiked(previous.liked);
        setCount(previous.count);
        toast({ title: "Could not update your like", description: result.message, variant: "destructive" });
        return;
      }
      if (typeof result.liked === "boolean") setLiked(result.liked);
      if (typeof result.likeCount === "number") setCount(result.likeCount);
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={isPending}
      aria-pressed={liked}
      aria-label={liked ? `Unlike this review (${label})` : `Like this review (${label})`}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs transition-[color,background-color,border-color,transform] active:scale-[0.96]",
        liked
          ? "border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/15"
          : "border-border text-muted-foreground hover:border-foreground/25 hover:text-foreground",
      )}
    >
      <Heart className={cn("h-3.5 w-3.5 transition-transform", liked && "scale-110 fill-current")} aria-hidden="true" />
      <span className="font-mono">{count}</span>
    </button>
  );
}
