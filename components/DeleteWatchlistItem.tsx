"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { removeFromWatchlist } from "@/app/actions";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/use-toast";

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
  const ids = useId();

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
        type="button"
        aria-label={`Remove ${title} from list`}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        onClick={() => setIsOpen(true)}
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <Modal
        open={isOpen}
        onClose={() => setIsOpen(false)}
        role="alertdialog"
        labelledBy={`${ids}-title`}
        describedBy={`${ids}-description`}
        busy={isPending}
        className="max-w-sm"
      >
        <h2 id={`${ids}-title`} className="pr-8 text-lg font-semibold text-foreground">
          Remove from watchlist?
        </h2>
        <p id={`${ids}-description`} className="mt-3 text-sm leading-6 text-muted-foreground">
          Are you sure you want to remove <strong className="text-foreground">{title}</strong> from this watchlist?
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            data-autofocus
            className="rounded-full border border-border px-4 py-2.5 text-xs font-semibold text-muted-foreground transition hover:bg-secondary hover:text-foreground"
            onClick={() => setIsOpen(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirmRemove}
            disabled={isPending}
            className="inline-flex min-w-28 items-center justify-center gap-2 rounded-full bg-destructive px-4 py-2.5 text-xs font-semibold text-destructive-foreground transition hover:bg-destructive/90 disabled:cursor-wait disabled:opacity-70"
          >
            {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            {isPending ? "Removing…" : "Remove title"}
          </button>
        </div>
      </Modal>
    </>
  );
}

export default DeleteWatchlistItem;
