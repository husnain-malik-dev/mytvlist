"use client";

import Link from "next/link";
import { Loader2, Reply, Send } from "lucide-react";
import { useState, useTransition } from "react";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { createForumReply } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { FORUM_REPLY_MAX_LENGTH } from "@/lib/forum";

type ForumReplyComposerProps = {
  postId: string;
  parentId?: string | null;
  compact?: boolean;
  onComplete?: () => void;
};

export function ForumReplyComposer({ postId, parentId = null, compact = false, onComplete }: ForumReplyComposerProps) {
  const { isLoaded, userId } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await createForumReply(formData);
      if (!result.ok) { setError(result.message); return; }
      setText("");
      setError("");
      onComplete?.();
      toast({ title: "Reply posted", description: "Your reply is now part of the conversation." });
      router.refresh();
    });
  }

  if (!isLoaded) return <div className="h-28 animate-pulse rounded-2xl border border-border bg-card/50" />;
  if (!userId) return <div className="rounded-2xl border border-border bg-card/50 p-5 text-center"><Reply className="mx-auto h-6 w-6 text-primary" /><p className="mt-2 text-sm text-muted-foreground">Sign in to join the conversation.</p><Button asChild size="sm" className="mt-4"><Link href="/sign-in">Sign in</Link></Button></div>;

  return <form onSubmit={submit} className={`rounded-2xl border border-border bg-card/60 ${compact ? "p-3" : "p-4 sm:p-5"}`}>
    <input type="hidden" name="postId" value={postId} />
    <input type="hidden" name="parentId" value={parentId || ""} />
    <textarea name="text" value={text} onChange={(event) => setText(event.target.value)} maxLength={FORUM_REPLY_MAX_LENGTH} rows={compact ? 3 : 5} placeholder={parentId ? "Write a reply..." : "Add something thoughtful to the discussion..."} className="w-full resize-y rounded-xl border border-border bg-secondary/50 px-3 py-3 text-sm leading-6 text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20" />
    <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between"><div className="text-xs text-destructive">{error}</div><div className="flex items-center justify-end gap-3"><span className="text-xs text-muted-foreground">{text.length}/{FORUM_REPLY_MAX_LENGTH}</span><Button type="submit" disabled={isPending || !text.trim()} size="sm">{isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Send className="mr-2 h-3.5 w-3.5" />Reply</>}</Button></div></div>
  </form>;
}
