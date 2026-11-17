"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PenLine, Trash2 } from "lucide-react";
import { deleteReview, saveReview } from "@/app/actions";
import { ratingLabels } from "@/components/TitleListForm";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/use-toast";
import { normalizeReviewBody, REVIEW_MAX_LENGTH, REVIEW_MIN_LENGTH } from "@/lib/reviews";
import { cn } from "@/lib/utils";

type ReviewComposerProps = {
  mediaType: "movie" | "tv";
  showId: string;
  title: string;
  isSignedIn: boolean;
  /** Present when editing an existing review. */
  existing?: { id: string; body: string; containsSpoilers: boolean } | null;
  /** The viewer's current list rating, used to prefill. */
  currentRating: number | null;
  isOnList: boolean;
  variant?: "primary" | "subtle";
};

/** Write / edit / delete the viewer's review in a modal. */
export default function ReviewComposer({
  mediaType,
  showId,
  title,
  isSignedIn,
  existing = null,
  currentRating,
  isOnList,
  variant = "primary",
}: ReviewComposerProps) {
  const router = useRouter();
  const ids = useId();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState(existing?.body ?? "");
  const [rating, setRating] = useState(currentRating ? String(currentRating) : "");
  const [spoilers, setSpoilers] = useState(existing?.containsSpoilers ?? false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isPending, startTransition] = useTransition();
  const length = normalizeReviewBody(body).length;

  function show() {
    if (!isSignedIn) {
      router.push(`/sign-in?redirect_url=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    setBody(existing?.body ?? body);
    setRating(currentRating ? String(currentRating) : rating);
    setSpoilers(existing?.containsSpoilers ?? spoilers);
    setErrors({});
    setConfirmDelete(false);
    setOpen(true);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!rating) nextErrors.rating = "Choose a rating from 1 to 10.";
    if (length < REVIEW_MIN_LENGTH) nextErrors.body = `Write at least ${REVIEW_MIN_LENGTH} characters.`;
    if (length > REVIEW_MAX_LENGTH) nextErrors.body = `Keep it under ${REVIEW_MAX_LENGTH.toLocaleString()} characters.`;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const formData = new FormData();
    formData.set("mediaType", mediaType);
    formData.set("showId", showId);
    formData.set("body", body);
    formData.set("rating", rating);
    formData.set("containsSpoilers", String(spoilers));
    startTransition(async () => {
      const result = await saveReview(formData);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        toast({ title: "Review not saved", description: result.message, variant: "destructive" });
        return;
      }
      toast({
        title: existing ? "Review updated" : "Review posted",
        description: !isOnList ? `${title} was added to your list as Completed.` : undefined,
      });
      setOpen(false);
      router.refresh();
    });
  }

  function remove() {
    if (!existing) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    const formData = new FormData();
    formData.set("reviewId", existing.id);
    startTransition(async () => {
      const result = await deleteReview(formData);
      if (!result.ok) {
        toast({ title: "Could not delete", description: result.message, variant: "destructive" });
        return;
      }
      toast({ title: "Review deleted", description: "Your rating is still on your list." });
      setOpen(false);
      setBody("");
      router.refresh();
    });
  }

  return (
    <>
      {variant === "primary" ? (
        <Button type="button" onClick={show} className="rounded-full">
          <PenLine className="mr-2 h-4 w-4" aria-hidden="true" />
          {existing ? "Edit your review" : "Write a review"}
        </Button>
      ) : (
        <button
          type="button"
          onClick={show}
          className="inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
          Edit
        </button>
      )}

      <Modal open={open} onClose={() => setOpen(false)} labelledBy={`${ids}-title`} busy={isPending} className="max-w-xl pb-0 sm:pb-0">
          <form onSubmit={submit} className="flex flex-col">
            <h2 id={`${ids}-title`} className="pr-8 text-lg font-semibold text-foreground">
              {existing ? "Edit your review" : "Write a review"}
            </h2>
            <p className="mt-1 truncate text-sm text-muted-foreground">{title}</p>

            <label htmlFor={`${ids}-rating`} className="mt-5 block text-[13px] text-muted-foreground">
              Your rating
            </label>
            <select
              id={`${ids}-rating`}
              value={rating}
              onChange={(event) => setRating(event.target.value)}
              aria-invalid={Boolean(errors.rating)}
              className="mt-2 h-11 w-full rounded-xl border border-input bg-secondary/60 px-3 text-sm text-foreground outline-none focus:border-foreground/30"
            >
              <option value="">Choose a rating</option>
              {ratingLabels.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {errors.rating && <p className="mt-1.5 text-xs text-destructive">{errors.rating}</p>}
            <p className="mt-1.5 text-xs text-muted-foreground">
              {isOnList ? "This is the same rating as on your list." : "Saving adds this title to your list as Completed."}
            </p>

            <label htmlFor={`${ids}-body`} className="mt-5 block text-[13px] text-muted-foreground">
              Your review
            </label>
            <textarea
              id={`${ids}-body`}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={6}
              maxLength={REVIEW_MAX_LENGTH + 200}
              placeholder="What worked, what didn't, and who would enjoy it?"
              aria-invalid={Boolean(errors.body)}
              aria-describedby={`${ids}-count`}
              className="mt-2 h-[24dvh] max-h-[50dvh] min-h-[110px] w-full resize-y rounded-xl sm:h-auto sm:min-h-[180px] border border-input bg-secondary/60 px-3 py-2.5 text-[15px] leading-relaxed text-foreground outline-none focus:border-foreground/30"
            />
            <div className="mt-1.5 flex items-center justify-between gap-3 text-xs">
              <span className="text-destructive">{errors.body}</span>
              <span
                id={`${ids}-count`}
                className={cn(
                  "shrink-0 font-mono",
                  length > REVIEW_MAX_LENGTH ? "text-destructive" : length < REVIEW_MIN_LENGTH ? "text-muted-foreground" : "text-foreground/70",
                )}
              >
                {length < REVIEW_MIN_LENGTH ? `${REVIEW_MIN_LENGTH - length} more to go` : `${length.toLocaleString()}/${REVIEW_MAX_LENGTH.toLocaleString()}`}
              </span>
            </div>

            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-border/70 p-3">
              <input
                type="checkbox"
                checked={spoilers}
                onChange={(event) => setSpoilers(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[hsl(var(--signal))]"
              />
              <span>
                <span className="block text-sm text-foreground">Contains spoilers</span>
                <span className="block text-xs text-muted-foreground">Readers will see a blurred preview until they choose to read it.</span>
              </span>
            </label>

            {/* Sticky so the actions stay reachable while typing on a phone. */}
            <div className="sticky bottom-0 z-10 -mx-5 mt-5 border-t border-border/70 bg-popover px-5 pb-5 pt-3 sm:-mx-6 sm:px-6 sm:pb-6 sm:pt-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="order-1 grid grid-cols-2 gap-2 sm:order-2 sm:flex">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isPending} className="w-full sm:w-auto">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
                    {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    {existing ? "Save changes" : "Post review"}
                  </Button>
                </div>
                {existing && (
                  <button
                    type="button"
                    onClick={remove}
                    disabled={isPending}
                    className={cn(
                      "order-2 inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-3 text-[13px] transition-colors sm:order-1 sm:h-9",
                      confirmDelete
                        ? "bg-destructive text-destructive-foreground"
                        : "text-muted-foreground hover:bg-destructive/10 hover:text-destructive",
                    )}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {confirmDelete ? "Tap again to delete" : "Delete review"}
                  </button>
                )}
              </div>
            </div>
          </form>
      </Modal>
    </>
  );
}
