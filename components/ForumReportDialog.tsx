"use client";

import { Flag, Loader2, X } from "lucide-react";
import { useState, useTransition } from "react";
import { useAuth } from "@clerk/nextjs";
import { reportForumContent } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { FORUM_REPORT_REASONS } from "@/lib/forum";

export function ForumReportDialog({ target, targetId }: { target: "post" | "comment"; targetId: string }) {
  const { userId } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<(typeof FORUM_REPORT_REASONS)[number]>("spam");
  const [details, setDetails] = useState("");
  const [isPending, startTransition] = useTransition();

  function show() {
    if (!userId) {
      toast({ title: "Sign in to report content" });
      return;
    }
    setOpen(true);
  }

  function submit() {
    const formData = new FormData();
    formData.set("target", target);
    formData.set("targetId", targetId);
    formData.set("reason", reason);
    formData.set("details", details);
    startTransition(async () => {
      const result = await reportForumContent(formData);
      if (!result.ok) {
        toast({ title: "Report not submitted", description: result.message, variant: "destructive" });
        return;
      }
      toast({ title: "Report received", description: "Thank you. A moderator can now review it." });
      setOpen(false);
      setDetails("");
    });
  }

  return <>
    <Button type="button" variant="ghost" size="sm" onClick={show} className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"><Flag className="mr-1.5 h-3.5 w-3.5" />Report</Button>
    {open && <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="report-title">
      <button type="button" aria-label="Close report dialog" className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in-0 duration-200" onClick={() => !isPending && setOpen(false)} />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-popover p-6 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.9)] animate-in fade-in-0 zoom-in-95 duration-200">
        <button type="button" aria-label="Close report dialog" className="absolute right-4 top-4 rounded-full p-1.5 text-muted-foreground hover:bg-secondary" onClick={() => setOpen(false)} disabled={isPending}><X className="h-4 w-4" /></button>
        <h2 id="report-title" className="text-lg font-semibold text-foreground">Report {target === "post" ? "discussion" : "reply"}</h2>
        <p className="mt-2 text-sm text-muted-foreground">Tell the moderation team what needs attention.</p>
        <label className="mt-5 block text-[13px] text-muted-foreground" htmlFor={`report-reason-${targetId}`}>Reason</label>
        <select id={`report-reason-${targetId}`} value={reason} onChange={(event) => setReason(event.target.value as typeof reason)} className="mt-2 h-11 w-full rounded-xl border border-input bg-secondary/60 px-3 outline-none focus:border-foreground/30 text-sm text-foreground">
          {FORUM_REPORT_REASONS.map((value) => <option key={value} value={value}>{value.charAt(0).toUpperCase() + value.slice(1)}</option>)}
        </select>
        <label className="mt-4 block text-[13px] text-muted-foreground" htmlFor={`report-details-${targetId}`}>Details (optional)</label>
        <textarea id={`report-details-${targetId}`} value={details} onChange={(event) => setDetails(event.target.value)} maxLength={500} rows={4} className="mt-2 w-full rounded-xl border border-input bg-secondary/60 px-3 outline-none focus:border-foreground/30 py-2 text-sm text-foreground" />
        <div className="mt-6 flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>Cancel</Button><Button onClick={submit} disabled={isPending}>{isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Submitting</> : "Submit report"}</Button></div>
      </div>
    </div>}
  </>;
}
