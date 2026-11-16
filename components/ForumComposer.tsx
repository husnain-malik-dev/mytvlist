"use client";

import Image from "next/image";
import Link from "next/link";
import { ImagePlus, Loader2, MessageSquarePlus, X } from "lucide-react";
import { useState, useTransition } from "react";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { createForumPost } from "@/app/actions";
import { UploadDropzone } from "@/components/Uploadthing";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { FORUM_BODY_MAX_LENGTH, FORUM_TITLE_MAX_LENGTH, type ForumTitleSnapshot } from "@/lib/forum";
import { ForumTitlePicker } from "@/components/ForumTitlePicker";

type ForumComposerProps = {
  standalone?: boolean;
};

export function ForumComposer({ standalone = false }: ForumComposerProps) {
  const { isLoaded, userId } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [linkedTitle, setLinkedTitle] = useState<ForumTitleSnapshot | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    const formData = new FormData(event.currentTarget);
    if (linkedTitle) {
      formData.set("linkedMediaType", linkedTitle.mediaType);
      formData.set("linkedMediaId", String(linkedTitle.id));
      formData.set("linkedMediaTitle", linkedTitle.title);
      formData.set("linkedMediaPoster", linkedTitle.posterPath || "");
    }

    startTransition(async () => {
      const result = await createForumPost(formData);
      if (!result.ok) {
        setError(result.message);
        setFieldErrors(result.fieldErrors || {});
        return;
      }

      toast({ title: "Discussion created", description: "Your conversation is now live." });
      if (result.postId) router.push(`/forums/${result.postId}`);
    });
  }

  if (!isLoaded) {
    return <div className="h-48 animate-pulse rounded-2xl border border-border bg-card/60" />;
  }

  if (!userId) {
    return (
      <Card className="border-border bg-card/70 p-6 shadow-xl shadow-black/10">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary"><MessageSquarePlus className="h-5 w-5" /></div>
          <div className="flex-1"><p className="font-semibold text-foreground">Join the conversation</p><p className="text-sm text-muted-foreground">Sign in to start a discussion or reply.</p></div>
          <Button asChild><Link href="/sign-in">Sign in</Link></Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className={`border-border bg-card/70 shadow-xl shadow-black/10 ${standalone ? "p-5 sm:p-7" : "p-4 sm:p-5"}`}>
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary"><MessageSquarePlus className="h-5 w-5" /></div>
        <div><h1 className="text-lg font-bold text-foreground">{standalone ? "Start a discussion" : "What are you watching?"}</h1><p className="text-sm text-muted-foreground">Share a thought, question, or recommendation with the community.</p></div>
      </div>

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="forum-title" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Title</label>
          <input id="forum-title" name="title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={FORUM_TITLE_MAX_LENGTH} placeholder="Give your discussion a clear title" className="h-12 w-full rounded-xl border border-border bg-secondary/60 px-4 text-base text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20" />
          {fieldErrors.title && <p className="mt-1 text-xs text-destructive">{fieldErrors.title}</p>}
        </div>
        <div>
          <label htmlFor="forum-body" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Body</label>
          <textarea id="forum-body" name="bodyText" value={bodyText} onChange={(event) => setBodyText(event.target.value)} maxLength={FORUM_BODY_MAX_LENGTH} rows={standalone ? 9 : 5} placeholder="What would you like to talk about?" className="min-h-32 w-full resize-y rounded-xl border border-border bg-secondary/60 px-4 py-3 text-sm leading-6 text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20" />
          <div className="mt-1 flex justify-between gap-3 text-xs text-muted-foreground"><span>{fieldErrors.bodyText || "Plain text keeps discussions quick and readable."}</span><span className="shrink-0 tabular-nums">{bodyText.length.toLocaleString()}/{FORUM_BODY_MAX_LENGTH.toLocaleString()}</span></div>
        </div>

        <ForumTitlePicker value={linkedTitle} onChange={setLinkedTitle} />

        <input type="hidden" name="imageUrl" value={imageUrl} />
        {!showUpload && !imageUrl && <Button type="button" variant="outline" size="sm" onClick={() => setShowUpload(true)} className="border-border text-muted-foreground hover:text-foreground"><ImagePlus className="mr-2 h-4 w-4" />Add an image</Button>}
        {showUpload && !imageUrl && <div className="rounded-xl border border-dashed border-border bg-secondary/30 p-3"><div className="mb-2 flex items-center justify-between"><span className="text-sm font-semibold text-foreground">Optional image</span><button type="button" onClick={() => setShowUpload(false)} aria-label="Close image upload" className="rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"><X className="h-4 w-4" /></button></div><UploadDropzone endpoint="imageUploader" onClientUploadComplete={(res) => { setImageUrl(res[0]?.ufsUrl || res[0]?.url || ""); setShowUpload(false); }} onUploadError={() => setError("Image upload failed. Please try again.")} config={{ mode: "auto" }} /></div>}
        {imageUrl && <div className="relative overflow-hidden rounded-xl border border-border"><Image src={imageUrl} alt="Discussion attachment" width={900} height={500} className="max-h-72 w-full object-cover" /><button type="button" onClick={() => setImageUrl("")} aria-label="Remove image" className="absolute right-3 top-3 rounded-full bg-background/85 p-2 text-foreground shadow-lg"><X className="h-4 w-4" /></button></div>}

        {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Be specific, be kind, and keep spoilers clearly marked.</p>
          <Button type="submit" disabled={isPending} className="min-w-40">
            {isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Publishing...</> : "Publish discussion"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
