"use client";

import { useAuth } from "@clerk/nextjs";
import { ArrowBigDown, ArrowBigUp } from "lucide-react";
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

    // Optimistic: reflect the vote immediately, roll back if the server refuses.
    const previous = { score, vote };
    const nextVote = vote === value ? 0 : value;
    setVote(nextVote);
    setScore(score + nextVote - vote);

    const formData = new FormData();
    formData.set("value", String(value));
    formData.set(target === "post" ? "postId" : "commentId", targetId);

    startTransition(async () => {
      const result = target === "post" ? await votePost(formData) : await voteComment(formData);
      if (!result.ok) {
        setScore(previous.score);
        setVote(previous.vote);
        toast({ title: "Vote not saved", description: result.message, variant: "destructive" });
        return;
      }
      if (typeof result.score === "number") setScore(result.score);
    });
  }

  const buttonClass = `${compact ? "h-7 w-7" : "h-8 w-8"} rounded-full transition-colors duration-150`;

  return (
    <div className={`flex items-center ${compact ? "gap-0.5" : "gap-1"}`}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Upvote"
        aria-pressed={vote === 1}
        disabled={isPending}
        onClick={() => submitVote(1)}
        className={`${buttonClass} ${vote === 1 ? "text-signal hover:text-signal" : "text-muted-foreground hover:text-foreground"}`}
      >
        <ArrowBigUp className={`h-[18px] w-[18px] transition-transform duration-200 ${vote === 1 ? "scale-110 fill-current" : ""}`} />
      </Button>
      <span className={`min-w-6 text-center font-mono text-[13px] tabular-nums transition-colors ${vote === 1 ? "text-signal" : "text-foreground/90"}`}>
        {score}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Downvote"
        aria-pressed={vote === -1}
        disabled={isPending}
        onClick={() => submitVote(-1)}
        className={`${buttonClass} ${vote === -1 ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
      >
        <ArrowBigDown className={`h-[18px] w-[18px] transition-transform duration-200 ${vote === -1 ? "scale-110 fill-current" : ""}`} />
      </Button>
    </div>
  );
}
