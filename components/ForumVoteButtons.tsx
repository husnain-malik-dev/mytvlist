"use client";

import { useAuth } from "@clerk/nextjs";
import { ArrowBigDown, ArrowBigUp, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { voteComment, votePost } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

type ForumVoteButtonsProps = {
  target: "post" | "comment";
  targetId: string;
  initialScore: number;
  initialVote: number;
  compact?: boolean;
};

export function ForumVoteButtons({
  target,
  targetId,
  initialScore,
  initialVote,
  compact = false,
}: ForumVoteButtonsProps) {
  const { userId } = useAuth();
  const { toast } = useToast();
  const [score, setScore] = useState(initialScore);
  const [vote, setVote] = useState(initialVote);
  const [isPending, startTransition] = useTransition();

  function submitVote(value: -1 | 1) {
    if (!userId) {
      toast({ title: "Sign in to vote", description: "Join the discussion to cast a vote." });
      return;
    }

    const formData = new FormData();
    formData.set("value", String(value));
    formData.set(target === "post" ? "postId" : "commentId", targetId);

    startTransition(async () => {
      const result = target === "post" ? await votePost(formData) : await voteComment(formData);
      if (!result.ok) {
        toast({ title: "Vote not saved", description: result.message, variant: "destructive" });
        return;
      }

      setScore(result.score ?? score);
      setVote(vote === value ? 0 : value);
      toast({ title: "Vote saved" });
    });
  }

  return (
    <div className={`flex items-center ${compact ? "gap-0.5" : "gap-1"}`}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Upvote"
        disabled={isPending}
        onClick={() => submitVote(1)}
        className={`${compact ? "h-7 w-7" : "h-8 w-8"} ${vote === 1 ? "text-primary" : "text-muted-foreground hover:text-primary"}`}
      >
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowBigUp className={`h-5 w-5 ${vote === 1 ? "fill-current" : ""}`} />}
      </Button>
      <span className={`min-w-6 text-center text-sm font-bold tabular-nums ${vote === 1 ? "text-primary" : vote === -1 ? "text-destructive" : "text-foreground"}`}>
        {score}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Downvote"
        disabled={isPending}
        onClick={() => submitVote(-1)}
        className={`${compact ? "h-7 w-7" : "h-8 w-8"} ${vote === -1 ? "text-destructive" : "text-muted-foreground hover:text-destructive"}`}
      >
        <ArrowBigDown className={`h-5 w-5 ${vote === -1 ? "fill-current" : ""}`} />
      </Button>
    </div>
  );
}
