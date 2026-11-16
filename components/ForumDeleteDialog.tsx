"use client";

import { Loader2, X } from "lucide-react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteForumPost, deleteForumReply } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

type ForumDeleteDialogProps = {
  target: "post" | "reply";
  targetId: string;
  title: string;
  onDeleted?: () => void;
};

export function ForumDeleteDialog({ target, targetId, title, onDeleted }: ForumDeleteDialogProps) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const { toast } = useToast();

  function remove() {
    const formData = new FormData();
    formData.set(target === "post" ? "postId" : "commentId", targetId);
    startTransition(async () => {
      const result = target === "post" ? await deleteForumPost(formData) : await deleteForumReply(formData);
      if (!result.ok) {
        toast({ title: "Couldn't remove content", description: result.message, variant: "destructive" });
        return;
      }
      toast({ title: target === "post" ? "Discussion removed" : "Reply removed", description: "The content has been hidden." });
      setOpen(false);
      onDeleted?.();
      if (target === "post") router.push("/forums");
      else router.refresh();
    });
  }

  return (
    <>
      <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(true)} className="h-8 px-2 text-xs text-muted-foreground hover:text-destructive">Remove</Button>
      {open && <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="remove-title">
        <button type="button" aria-label="Close confirmation" onClick={() => !isPending && setOpen(false)} className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-sm animate-in fade-in-0 duration-200" />
        <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-popover p-6 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.9)] animate-in fade-in-0 zoom-in-95 duration-200">
          <button type="button" aria-label="Close confirmation" disabled={isPending} onClick={() => setOpen(false)} className="absolute right-4 top-4 rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-50"><X className="h-4 w-4" /></button>
          
          <h2 id="remove-title" className="text-lg font-semibold text-foreground">Remove {target === "post" ? "discussion" : "reply"}?</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">This will hide <span className="font-semibold text-foreground">{title}</span> from the community. Replies will stay in the thread.</p>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="outline" disabled={isPending} onClick={() => setOpen(false)}>Cancel</Button><Button type="button" variant="destructive" disabled={isPending} onClick={remove} className="min-w-32">{isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Removing...</> : "Remove"}</Button></div>
        </div>
      </div>}
    </>
  );
}
