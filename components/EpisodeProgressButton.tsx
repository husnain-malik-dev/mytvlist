"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { incrementEpisodeProgress } from "@/app/actions";
import { toast } from "@/components/ui/use-toast";

export default function EpisodeProgressButton({ showId }: { showId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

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
      if (result.status === "COMPLETED") toast({ title: "Marked as completed" });
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={addEpisode}
      disabled={isPending}
      className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-[11px] font-bold text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-60"
    >
      {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Plus className="h-3.5 w-3.5" aria-hidden="true" />}
      Watched next episode
    </button>
  );
}
