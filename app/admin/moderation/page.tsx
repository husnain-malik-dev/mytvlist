import Link from "next/link";
import { currentUser } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { getPrisma } from "@/app/db/prisma";
import { ModerationReportActions } from "@/components/ModerationReportActions";
import { Card } from "@/components/ui/card";
import { isAdmin } from "@/lib/env";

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
      id: true, reason: true, details: true, createdAt: true, postId: true, commentId: true,
      reporter: { select: { id: true, userName: true } },
      post: { select: { title: true } },
      comment: { select: { text: true, postId: true } },
    },
  });

  return <main className="mx-auto min-h-screen max-w-5xl px-4 pb-24 pt-28 sm:px-6">
    <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Administration</p>
    <div className="mt-2 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-black text-foreground">Moderation queue</h1><p className="mt-2 text-sm text-muted-foreground">Open reports submitted by community members.</p></div><span className="rounded-full border border-border px-3 py-1 text-sm font-semibold">{reports.length} open</span></div>
    <div className="mt-8 space-y-4">
      {reports.length === 0 && <Card className="border-dashed p-10 text-center text-muted-foreground">No open reports.</Card>}
      {reports.map((report) => {
        const threadId = report.postId || report.comment?.postId;
        return <Card key={report.id} className="p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start"><div className="min-w-0"><div className="flex flex-wrap gap-2 text-xs font-bold uppercase tracking-wider text-primary"><span>{report.reason}</span><span className="text-muted-foreground">{report.postId ? "Discussion" : "Reply"}</span></div><h2 className="mt-2 break-words text-lg font-bold text-foreground">{report.post?.title || report.comment?.text || "Reported content"}</h2><p className="mt-2 text-sm text-muted-foreground">Reported by {report.reporter.userName || report.reporter.id} on {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(report.createdAt)}</p>{report.details && <p className="mt-3 rounded-xl bg-secondary/60 p-3 text-sm text-foreground">{report.details}</p>}</div><ModerationReportActions reportId={report.id} /></div>
          {threadId && <Link href={`/forums/${threadId}`} className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">Open discussion</Link>}
        </Card>;
      })}
    </div>
  </main>;
}
