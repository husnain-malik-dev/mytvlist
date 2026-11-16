import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Clock3, MessageCircle, Sparkles } from "lucide-react";
import { currentUser } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { getPrisma } from "@/app/db/prisma";
import { ForumDeleteDialog } from "@/components/ForumDeleteDialog";
import { ForumPostEditor } from "@/components/ForumPostEditor";
import { ForumReplies } from "@/components/ForumReplies";
import { ForumReplyComposer } from "@/components/ForumReplyComposer";
import { ForumVoteButtons } from "@/components/ForumVoteButtons";
import { ForumReportDialog } from "@/components/ForumReportDialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { getForumReplies } from "@/lib/forum-data";
import { buildForumReplyTree, extractTiptapText } from "@/lib/forum";
import getImagePath from "@/lib/getImagePath";
import { getTitlePath } from "@/lib/routes";

const rules = ["Remember the human", "Be kind and specific", "Use spoiler warnings when needed", "Search before starting a duplicate discussion"];

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const post = await getPrisma().post.findUnique({
    where: { id },
    select: { title: true, bodyText: true, textContent: true, deletedAt: true },
  }).catch(() => null);
  if (!post) return { title: "Discussion not found" };
  if (post.deletedAt) return { title: "Deleted discussion", robots: { index: false, follow: false } };

  const description = (post.bodyText ?? extractTiptapText(post.textContent)).replace(/\s+/g, " ").slice(0, 200);
  return {
    title: post.title,
    description: description || undefined,
    alternates: { canonical: `/forums/${id}` },
    openGraph: { type: "article", title: post.title, description: description || undefined, url: `/forums/${id}` },
  };
}

export default async function ForumDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  const post = await getPrisma().post.findUnique({
    where: { id },
    select: {
      id: true, title: true, bodyText: true, textContent: true, imageString: true,
      linkedMediaType: true, linkedMediaId: true, linkedMediaTitle: true, linkedMediaPoster: true,
      score: true, createdAt: true, editedAt: true, deletedAt: true, userId: true,
      user: { select: { id: true, userName: true, imageUrl: true } },
      _count: { select: { comments: { where: { deletedAt: null } } } },
    },
  });
  if (!post) notFound();

  const [replies, postVote] = await Promise.all([
    getForumReplies(post.id, user?.id || null),
    user
      ? getPrisma().postVote.findUnique({ where: { userId_postId: { userId: user.id, postId: post.id } }, select: { value: true } })
      : Promise.resolve(null),
  ]);
  const viewerVote = postVote?.value || 0;
  const profile = post.user?.userName || post.user?.id;
  const bodyText = post.bodyText ?? extractTiptapText(post.textContent);
  const isOwner = Boolean(user?.id && post.userId === user.id);

  return <main className="mx-auto mt-24 mb-32 max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
    <Link href="/forums" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"><ArrowLeft className="h-4 w-4" />Back to discussions</Link>
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0">
        <Card className="overflow-hidden border-border bg-card/70 shadow-xl shadow-black/10">
          <div className="p-5 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3"><Avatar className="h-10 w-10"><AvatarImage src={post.user?.imageUrl || ""} alt="" /><AvatarFallback className="bg-primary/15 font-bold text-primary">{(post.user?.userName || "U").slice(0, 1).toUpperCase()}</AvatarFallback></Avatar><div className="min-w-0"><Link href={profile ? `/my-list/${encodeURIComponent(profile)}` : "#"} className="font-semibold text-foreground hover:text-primary">{post.user?.userName || "Community member"}</Link><p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><Clock3 className="h-3 w-3" />{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(post.createdAt))}{post.editedAt && " · edited"}</p></div></div>
              {isOwner && !post.deletedAt && <div className="flex items-center gap-1"><ForumPostEditor postId={post.id} initialTitle={post.title} initialBody={bodyText} imageUrl={post.imageString} /><ForumDeleteDialog target="post" targetId={post.id} title="this discussion" /></div>}
            </div>

            <h1 className="mt-7 text-3xl font-black leading-tight tracking-tight text-foreground sm:text-4xl">{post.deletedAt ? "[deleted]" : post.title}</h1>
            {!post.deletedAt && <p className="mt-4 whitespace-pre-line break-words text-base leading-7 text-muted-foreground">{bodyText}</p>}

            {!post.deletedAt && post.linkedMediaTitle && post.linkedMediaType && post.linkedMediaId && <Link href={getTitlePath(post.linkedMediaType as "movie" | "tv", post.linkedMediaTitle, post.linkedMediaId)} className="mt-5 inline-flex items-center gap-3 rounded-xl border border-primary/25 bg-primary/10 p-2.5 text-sm font-semibold text-primary hover:bg-primary/15">{post.linkedMediaPoster ? <Image src={getImagePath(post.linkedMediaPoster, false, "w185")} alt="" width={32} height={44} className="h-11 w-8 rounded object-cover" /> : <Sparkles className="ml-1 h-5 w-5" />}<span>{post.linkedMediaTitle}</span><ArrowUpRight className="h-4 w-4" /></Link>}
            {!post.deletedAt && post.imageString && <div className="mt-6 overflow-hidden rounded-xl border border-border"><Image src={post.imageString} alt="Discussion attachment" width={1200} height={650} className="max-h-[560px] w-full object-cover" priority /></div>}

            <div className="mt-7 flex flex-wrap items-center gap-4 border-t border-border pt-4 text-sm text-muted-foreground"><ForumVoteButtons target="post" targetId={post.id} initialScore={post.score} initialVote={viewerVote} /><span className="inline-flex items-center gap-1.5"><MessageCircle className="h-4 w-4" />{post._count.comments} {post._count.comments === 1 ? "reply" : "replies"}</span>{!isOwner && !post.deletedAt && <ForumReportDialog target="post" targetId={post.id} />}</div>
          </div>
        </Card>

        <section className="mt-10"><div className="mb-4 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Conversation</p><h2 className="mt-1 text-2xl font-bold text-foreground">Replies <span className="text-muted-foreground">({post._count.comments})</span></h2></div></div><ForumReplyComposer postId={post.id} /><div className="mt-6"><ForumReplies replies={buildForumReplyTree(replies)} postId={post.id} /></div></section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start"><Card className="border-border bg-card/60 p-5"><div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary"><Sparkles className="h-4 w-4" /></div><h2 className="font-bold text-foreground">Community basics</h2></div><ul className="mt-5 space-y-3">{rules.map((rule, index) => <li key={rule} className="flex gap-3 text-sm leading-5 text-muted-foreground"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold text-primary">{index + 1}</span><span>{rule}</span></li>)}</ul></Card><Card className="border-border bg-card/60 p-5"><h2 className="font-bold text-foreground">Discussion info</h2><div className="mt-4 space-y-3 text-sm"><div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">Replies</span><span className="font-semibold text-foreground">{post._count.comments}</span></div><div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">Score</span><span className="font-semibold text-foreground">{post.score}</span></div></div></Card></aside>
    </div>
  </main>;
}
