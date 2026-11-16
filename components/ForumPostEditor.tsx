"use client";

import { Edit3, Loader2, X } from "lucide-react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { editForumPost } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { FORUM_BODY_MAX_LENGTH, FORUM_TITLE_MAX_LENGTH } from "@/lib/forum";

type ForumPostEditorProps = {
  postId: string;
  initialTitle: string;
  initialBody: string;
  imageUrl: string | null;
};

export function ForumPostEditor({ postId, initialTitle, initialBody, imageUrl }: ForumPostEditorProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(initialTitle);
  const [bodyText, setBodyText] = useState(initialBody);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await editForumPost(formData);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setError("");
      setOpen(false);
      toast({ title: "Discussion updated" });
      router.refresh();
    });
  }

  if (!open) {
    return <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(true)} className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"><Edit3 className="mr-1.5 h-3.5 w-3.5" />Edit</Button>;
  }

  return <div className="mt-5 rounded-2xl border border-border bg-secondary/40 p-4">
    <div className="mb-3 flex items-center justify-between"><p className="text-sm font-semibold text-foreground">Edit discussion</p><button type="button" aria-label="Close editor" onClick={() => setOpen(false)} className="rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"><X className="h-4 w-4" /></button></div>
    <form onSubmit={save} className="space-y-3">
      <input type="hidden" name="postId" value={postId} />
      <input type="hidden" name="imageUrl" value={imageUrl || ""} />
      <input name="title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={FORUM_TITLE_MAX_LENGTH} className="h-10 w-full rounded-lg border border-border bg-secondary/60 px-3 text-sm text-foreground outline-none focus:border-foreground/30" />
      <textarea name="bodyText" value={bodyText} onChange={(event) => setBodyText(event.target.value)} maxLength={FORUM_BODY_MAX_LENGTH} rows={5} className="w-full resize-y rounded-lg border border-border bg-secondary/60 px-3 py-2 text-sm leading-6 text-foreground outline-none focus:border-foreground/30" />
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      <div className="flex justify-end gap-2"><Button type="button" variant="ghost" size="sm" disabled={isPending} onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" size="sm" disabled={isPending || !title.trim() || !bodyText.trim()}>{isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</> : "Save changes"}</Button></div>
    </form>
  </div>;
}
