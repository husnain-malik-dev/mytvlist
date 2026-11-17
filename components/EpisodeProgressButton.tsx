"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Plus } from "lucide-react";
import { incrementEpisodeProgress, restoreEpisodeProgress } from "@/app/actions";
import { ToastAction } from "@/components/ui/toast";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

type EpisodeProgressButtonProps = {
  showId: string;
  /** Visible label, e.g. "Mark S2 E5 watched". */
  label?: string;
  /** Used in the confirmation toast, e.g. "S2 E5". */
  episodeCode?: string;
  showTitle?: string;
  /** "icon": a round check button (label kept for screen readers). */
  variant?: "subtle" | "primary" | "icon";
  className?: string;
};

/** Logs the next episode as watched, with an Undo in the confirmation toast. */
export default function EpisodeProgressButton({
  showId,
  label = "Watched next episode",
  episodeCode,
  showTitle,
  variant = "subtle",
  className,
}: EpisodeProgressButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function undo(previous: { status: string; episodesWatched: number | null }) {
    const formData = new FormData();
    formData.set("mediaType", "tv");
    formData.set("showId", showId);
    formData.set("status", previous.status);
    formData.set("episodesWatched", previous.episodesWatched === null ? "" : String(previous.episodesWatched));
    startTransition(async () => {
      const result = await restoreEpisodeProgress(formData);
      if (!result.ok) {
        toast({ title: "Could not undo", description: result.message, variant: "destructive" });
        return;
      }
      router.refresh();
    });
  }

  function addEpisode() {
    const formData = new FormData();
    formData.set("mediaType", "tv");
    formData.set("showId", showId);
    startTransition(async () => {
      const result = await incrementEpisodeProgress(formData);
      if (!result.ok) {
        toast({ title: "Could not update progress", description: result.message, variant: "destructive" });
        return;
      }
      const subject = [showTitle, episodeCode].filter(Boolean).join(" · ") || "Episode";
      const previous = result.previous;
      toast({
        title: result.status === "COMPLETED" ? `${showTitle || "Show"} completed` : `${subject} watched`,
        description: result.status === "COMPLETED" ? "You've watched every episode." : undefined,
        action: previous ? (
          <ToastAction altText="Undo marking this episode watched" onClick={() => undo(previous)}>
            Undo
          </ToastAction>
        ) : undefined,
      });
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={addEpisode}
      disabled={isPending}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full transition-[color,background-color,border-color,transform] active:scale-[0.97] disabled:opacity-60",
        variant === "primary"
          ? "h-9 bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary/85"
          : variant === "icon"
            ? "h-11 w-11 justify-center bg-primary text-primary-foreground hover:bg-primary/85"
            : "h-7 border border-border px-3 text-xs text-muted-foreground hover:border-foreground/25 hover:text-foreground",
        className,
      )}
    >
      {isPending ? (
        <Loader2 className={variant === "icon" ? "h-5 w-5 animate-spin" : "h-3.5 w-3.5 animate-spin"} aria-hidden="true" />
      ) : variant === "icon" ? (
        <Check className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
      ) : variant === "primary" ? (
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span className={variant === "icon" ? "sr-only" : undefined}>
        {variant === "icon" && episodeCode ? `Mark ${episodeCode} watched` : label}
      </span>
    </button>
  );
}
