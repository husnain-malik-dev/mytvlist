"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Loader2, Trash2, X } from "lucide-react";
import { removeFromWatchlist } from "@/app/actions";
import { toast } from "@/components/ui/use-toast";

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

function DeleteWatchlistItem({
  mediaType,
  showId,
  title,
}: {
  mediaType: string;
  showId: string;
  title: string;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const trigger = triggerRef.current;
    const dialog = dialogRef.current;

    // Move focus into the dialog (Cancel is the safe default).
    dialog?.querySelector<HTMLElement>("[data-autofocus]")?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        return;
      }
      if (event.key !== "Tab" || !dialog) return;
      // Keep keyboard focus trapped inside the modal.
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusable.length === 0) return;
      const firstElement = focusable[0];
      const lastElement = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      trigger?.focus(); // return focus to the button that opened the dialog
    };
  }, [isOpen]);

  function confirmRemove() {
    const formData = new FormData();
    formData.set("mediaType", mediaType);
    formData.set("showId", showId);
    startTransition(async () => {
      const result = await removeFromWatchlist(formData);
      if (!result.ok) {
        toast({ title: "Could not remove title", description: result.message, variant: "destructive" });
        return;
      }
      setIsOpen(false);
      toast({ title: "Removed from your list" });
      router.refresh();
    });
  }

  return (
    <>
      <button
        ref={triggerRef}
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
              if (event.currentTarget === event.target && !isPending) setIsOpen(false);
            }}
          >
            <div
              ref={dialogRef}
              className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl shadow-black/40"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby={titleId}
              aria-describedby={descriptionId}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                    <Trash2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2 id={titleId} className="mt-4 text-xl font-extrabold text-foreground">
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

              <p id={descriptionId} className="mt-3 text-sm leading-6 text-muted-foreground">
                Are you sure you want to remove <strong className="text-foreground">{title}</strong> from this watchlist?
              </p>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  data-autofocus
                  className="rounded-full border border-border px-4 py-2.5 text-xs font-bold text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                  onClick={() => setIsOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmRemove}
                  disabled={isPending}
                  className="inline-flex min-w-28 items-center justify-center gap-2 rounded-full bg-destructive px-4 py-2.5 text-xs font-extrabold text-destructive-foreground transition hover:bg-destructive/90 disabled:cursor-wait disabled:opacity-70"
                >
                  {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  {isPending ? "Removing…" : "Remove title"}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export default DeleteWatchlistItem;
