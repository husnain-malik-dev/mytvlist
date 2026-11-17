"use client";

import { Loader2 } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteForumPost, deleteForumReply } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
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
  const ids = useId();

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
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        role="alertdialog"
        labelledBy={`${ids}-title`}
        describedBy={`${ids}-description`}
        busy={isPending}
        className="max-w-md"
      >
        <h2 id={`${ids}-title`} className="pr-8 text-lg font-semibold text-foreground">Remove {target === "post" ? "discussion" : "reply"}?</h2>
        <p id={`${ids}-description`} className="mt-2 text-sm leading-6 text-muted-foreground">This will hide <span className="font-semibold text-foreground">{title}</span> from the community. Replies will stay in the thread.</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" disabled={isPending} onClick={() => setOpen(false)} data-autofocus>Cancel</Button>
          <Button type="button" variant="destructive" disabled={isPending} onClick={remove} className="min-w-32">{isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Removing...</> : "Remove"}</Button>
        </div>
      </Modal>
    </>
  );
}
