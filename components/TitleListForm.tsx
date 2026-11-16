"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BookmarkCheck, BookmarkPlus, Loader2, Plus, Trash2 } from "lucide-react";
import {
  incrementEpisodeProgress,
  removeFromWatchlist,
  saveWatchlistEntry,
} from "@/app/actions";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import {
  WATCH_STATUS_LABELS,
  WATCH_STATUSES,
  type WatchStatus,
} from "@/lib/watchlist";

const NO_RATING = "none";

const ratingLabels = [
  { value: "10", label: "(10) Masterpiece" },
  { value: "9", label: "(9) Great" },
  { value: "8", label: "(8) Very Good" },
  { value: "7", label: "(7) Good" },
  { value: "6", label: "(6) Fine" },
  { value: "5", label: "(5) Average" },
  { value: "4", label: "(4) Bad" },
  { value: "3", label: "(3) Very Bad" },
  { value: "2", label: "(2) Horrible" },
  { value: "1", label: "(1) Appalling" },
];

export type TitleListEntry = {
  status: WatchStatus;
  showRating: number | null;
  episodesWatched: number | null;
};

type TitleListFormProps = {
  mediaType: "movie" | "tv";
  showId: string;
  isSignedIn: boolean;
  totalEpisodes?: number | null;
  entry: TitleListEntry | null;
};

export default function TitleListForm({
  mediaType,
  showId,
  isSignedIn,
  totalEpisodes,
  entry,
}: TitleListFormProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [pendingAction, setPendingAction] = useState<"save" | "remove" | "episode" | null>(null);
  const [saved, setSaved] = useState(entry !== null);
  const [status, setStatus] = useState<WatchStatus>(entry?.status ?? "PLAN_TO_WATCH");
  const [rating, setRating] = useState(entry?.showRating ? String(entry.showRating) : NO_RATING);
  const [episodes, setEpisodes] = useState(entry?.episodesWatched?.toString() ?? "");
  const isTv = mediaType === "tv";

  function baseFormData() {
    const formData = new FormData();
    formData.set("mediaType", mediaType);
    formData.set("showId", showId);
    return formData;
  }

  function requireSignIn() {
    if (isSignedIn) return false;
    router.push(`/sign-in?redirect_url=${encodeURIComponent(pathname)}`);
    return true;
  }

  function save() {
    if (requireSignIn()) return;
    const formData = baseFormData();
    formData.set("status", status);
    formData.set("showRating", rating === NO_RATING ? "" : rating);
    if (isTv) formData.set("episodesWatched", episodes);

    setPendingAction("save");
    startTransition(async () => {
      const result = await saveWatchlistEntry(formData);
      setPendingAction(null);
      if (!result.ok) {
        toast({ title: "Could not save title", description: result.message, variant: "destructive" });
        return;
      }
      if (result.status) setStatus(result.status as WatchStatus);
      if (isTv) setEpisodes(result.episodesWatched?.toString() ?? "");
      toast({ title: saved ? "List updated" : "Saved to your list" });
      setSaved(true);
      router.refresh();
    });
  }

  function addEpisode() {
    if (requireSignIn()) return;
    setPendingAction("episode");
    startTransition(async () => {
      const result = await incrementEpisodeProgress(baseFormData());
      setPendingAction(null);
      if (!result.ok) {
        toast({ title: "Could not update progress", description: result.message, variant: "destructive" });
        return;
      }
      if (result.status) setStatus(result.status as WatchStatus);
      setEpisodes(result.episodesWatched?.toString() ?? "");
      router.refresh();
    });
  }

  function remove() {
    setPendingAction("remove");
    startTransition(async () => {
      const result = await removeFromWatchlist(baseFormData());
      setPendingAction(null);
      if (!result.ok) {
        toast({ title: "Could not remove title", description: result.message, variant: "destructive" });
        return;
      }
      setSaved(false);
      setStatus("PLAN_TO_WATCH");
      setRating(NO_RATING);
      setEpisodes("");
      toast({ title: "Removed from your list" });
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="flex w-full max-w-xl flex-col gap-3"
    >
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <Select value={status} onValueChange={(value) => setStatus(value as WatchStatus)}>
          <SelectTrigger aria-label="Watch status" className="h-10 w-full rounded-full border-border/70 bg-card/80 text-xs sm:w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {WATCH_STATUSES.map((value) => (
              <SelectItem key={value} value={value}>
                {WATCH_STATUS_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={rating} onValueChange={setRating}>
          <SelectTrigger aria-label="Your rating" className="h-10 w-full rounded-full border-border/70 bg-card/80 text-xs sm:w-[170px]">
            <SelectValue placeholder="Rate title" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_RATING}>No rating</SelectItem>
            {ratingLabels.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {isTv && (
          <label className="col-span-2 flex h-10 items-center gap-2 rounded-full border border-border/70 bg-card/80 px-4 text-xs text-muted-foreground sm:col-span-1">
            <span>Episodes</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={totalEpisodes ?? undefined}
              value={episodes}
              onChange={(event) => setEpisodes(event.target.value)}
              placeholder="0"
              className="w-14 bg-transparent text-center font-semibold text-foreground outline-none"
              aria-label="Episodes watched"
            />
            {totalEpisodes ? <span>/ {totalEpisodes}</span> : null}
          </label>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="submit"
          variant="outline"
          disabled={isPending}
          className="h-10 gap-1.5 rounded-xl px-4 sm:min-w-[136px]"
        >
          {pendingAction === "save" ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : saved ? (
            <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
          ) : (
            <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
          )}
          {pendingAction === "save" ? "Saving…" : saved ? "Update list" : "Add to list"}
        </Button>

        {saved && isTv && (
          <Button
            type="button"
            variant="ghost"
            disabled={isPending || (!!totalEpisodes && Number(episodes) >= totalEpisodes)}
            onClick={addEpisode}
            className="h-10 gap-1 rounded-xl px-3 text-xs"
          >
            {pendingAction === "episode" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Watched next episode
          </Button>
        )}

        {saved && (
          <Button
            type="button"
            variant="ghost"
            disabled={isPending}
            onClick={remove}
            className="h-10 gap-1 rounded-xl px-3 text-xs text-muted-foreground hover:text-destructive"
          >
            {pendingAction === "remove" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            Remove
          </Button>
        )}
      </div>
    </form>
  );
}
