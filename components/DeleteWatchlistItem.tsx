"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { createPortal } from "react-dom";
import { Loader2, Trash2, X } from "lucide-react";
import { handleDeleteFromListAction } from "@/app/actions";

function DeleteSubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex min-w-28 items-center justify-center gap-2 rounded-full bg-destructive px-4 py-2.5 text-xs font-extrabold text-destructive-foreground transition hover:bg-destructive/90 disabled:cursor-wait disabled:opacity-70"
    >
      {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
      {pending ? "Removing…" : "Remove title"}
    </button>
  );
}

function DeleteWatchlistItem({
  mediaType,
  showId,
  title,
}: {
  mediaType: string;
  showId: string;
  title: string;
}) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  return (
    <>
      <button
        type="button"
        aria-label={`Remove ${title} from list`}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border/70 bg-background/70 text-muted-foreground transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        onClick={() => setIsOpen(true)}
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            role="presentation"
            onMouseDown={(event) => {
              if (event.currentTarget === event.target) setIsOpen(false);
            }}
          >
            <div
              className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl shadow-black/40"
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-watchlist-title"
              aria-describedby="delete-watchlist-description"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                    <Trash2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2 id="delete-watchlist-title" className="mt-4 text-xl font-extrabold text-foreground">
                    Remove from watchlist?
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Close confirmation"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  onClick={() => setIsOpen(false)}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <p id="delete-watchlist-description" className="mt-3 text-sm leading-6 text-muted-foreground">
                Are you sure you want to remove <strong className="text-foreground">{title}</strong> from this watchlist?
              </p>

              <form action={handleDeleteFromListAction} className="mt-6 flex justify-end gap-3">
                <input type="hidden" name="mediaType" value={mediaType} />
                <input type="hidden" name="showId" value={showId} />
                <button
                  type="button"
                  className="rounded-full border border-border px-4 py-2.5 text-xs font-bold text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                  onClick={() => setIsOpen(false)}
                >
                  Cancel
                </button>
                <DeleteSubmitButton />
              </form>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export default DeleteWatchlistItem;
