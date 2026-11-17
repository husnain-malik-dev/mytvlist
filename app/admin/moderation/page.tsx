import Link from "next/link";
import { currentUser } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { getPrisma } from "@/app/db/prisma";
import { ModerationReportActions } from "@/components/ModerationReportActions";
import { Card } from "@/components/ui/card";
import { isAdmin } from "@/lib/env";
import { getTitlePath } from "@/lib/routes";

export const metadata = { title: "Moderation" };
export const dynamic = "force-dynamic";

export default async function ModerationPage() {
  const user = await currentUser();
  if (!user) redirect("/sign-in");
  if (!isAdmin(user.id)) notFound();

  const reports = await getPrisma().moderationReport.findMany({
    where: { status: "OPEN" },
    orderBy: { createdAt: "asc" },
    take: 100,
    select: {
      id: true, reason: true, details: true, createdAt: true, postId: true, commentId: true, reviewId: true,
      reporter: { select: { id: true, userName: true } },
      post: { select: { title: true, deletedAt: true, user: { select: { id: true, userName: true, suspendedAt: true } } } },
      comment: { select: { text: true, postId: true, deletedAt: true, user: { select: { id: true, userName: true, suspendedAt: true } } } },
      review: { select: { body: true, title: true, mediaType: true, showId: true, deletedAt: true, user: { select: { id: true, userName: true, suspendedAt: true } } } },
    },
  });

  return <main className="mx-auto min-h-screen max-w-5xl px-4 pb-24 pt-28 sm:px-6">
    <p className="text-xs font-medium text-muted-foreground">Administration</p>
    <div className="mt-2 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-semibold text-foreground">Moderation queue</h1><p className="mt-2 text-sm text-muted-foreground">Open reports submitted by community members.</p></div><span className="rounded-full border border-border px-3 py-1 text-sm font-semibold">{reports.length} open</span></div>
    <div className="mt-8 space-y-4">
      {reports.length === 0 && <Card className="border-dashed p-10 text-center text-muted-foreground">No open reports.</Card>}
      {reports.map((report) => {
        const threadId = report.postId || report.comment?.postId;
        const author = report.post?.user ?? report.comment?.user ?? report.review?.user ?? null;
        const contentDeleted = Boolean(report.post?.deletedAt ?? report.comment?.deletedAt ?? report.review?.deletedAt);
        const reviewHref = report.review
          ? `${getTitlePath(report.review.mediaType === "movie" ? "movie" : "tv", report.review.title, report.review.showId)}/reviews`
          : null;
        return <Card key={report.id} className="p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start"><div className="min-w-0"><div className="flex flex-wrap gap-2 text-xs font-medium text-muted-foreground"><span>{report.reason}</span><span className="text-muted-foreground">{report.postId ? "Discussion" : report.reviewId ? `Review of ${report.review?.title || "a title"}` : "Reply"}</span></div><h2 className="mt-2 line-clamp-4 whitespace-pre-line break-words text-lg font-semibold text-foreground">{report.post?.title || report.comment?.text || report.review?.body || "Reported content"}</h2><p className="mt-2 text-sm text-muted-foreground">Reported by {report.reporter.userName || report.reporter.id} on {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(report.createdAt)}</p><p className="mt-1 text-sm text-muted-foreground">Author: {author ? (author.userName || author.id) : "deleted account"}{author?.suspendedAt && <span className="ml-2 rounded bg-destructive/15 px-1.5 py-0.5 text-xs font-semibold text-destructive">Suspended</span>}{contentDeleted && <span className="ml-2 rounded bg-secondary px-1.5 py-0.5 text-xs font-semibold">Content removed</span>}</p>{report.details && <p className="mt-3 rounded-xl bg-secondary/60 p-3 text-sm text-foreground">{report.details}</p>}</div><ModerationReportActions reportId={report.id} hasAuthor={Boolean(author)} authorSuspended={Boolean(author?.suspendedAt)} contentDeleted={contentDeleted} /></div>
          {reviewHref && <Link href={reviewHref} className="mt-4 inline-block text-sm font-medium text-foreground underline decoration-foreground/25 underline-offset-4 hover:decoration-foreground">Open reviews</Link>}
          {threadId && <Link href={`/forums/${threadId}`} className="mt-4 inline-block text-sm font-medium text-foreground underline decoration-foreground/25 underline-offset-4 hover:decoration-foreground">Open discussion</Link>}
        </Card>;
      })}
    </div>
  </main>;
}
