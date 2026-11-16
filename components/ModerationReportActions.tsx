"use client";

import { Ban, Check, Loader2, ShieldCheck, Trash2, X } from "lucide-react";
import { useState, useTransition } from "react";
import { resolveModerationReport } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

type ModerationAction = "RESOLVE" | "DISMISS" | "REMOVE_CONTENT" | "SUSPEND_AUTHOR" | "UNSUSPEND_AUTHOR";

const successMessages: Record<ModerationAction, string> = {
  RESOLVE: "Report resolved",
  DISMISS: "Report dismissed",
  REMOVE_CONTENT: "Content removed",
  SUSPEND_AUTHOR: "Author suspended",
  UNSUSPEND_AUTHOR: "Author unsuspended",
};

const confirmations: Partial<Record<ModerationAction, string>> = {
  REMOVE_CONTENT: "Remove this content for everyone? This resolves all open reports about it.",
  SUSPEND_AUTHOR: "Suspend this author from posting, replying, voting and reporting?",
};

export function ModerationReportActions({
  reportId,
  hasAuthor,
  authorSuspended,
  contentDeleted,
}: {
  reportId: string;
  hasAuthor: boolean;
  authorSuspended: boolean;
  contentDeleted: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [active, setActive] = useState<ModerationAction | null>(null);
  const { toast } = useToast();

  function run(action: ModerationAction) {
    const confirmation = confirmations[action];
    if (confirmation && !window.confirm(confirmation)) return;

    const formData = new FormData();
    formData.set("reportId", reportId);
    formData.set("action", action);
    setActive(action);
    startTransition(async () => {
      const result = await resolveModerationReport(formData);
      setActive(null);
      if (!result.ok) {
        toast({ title: "Report not updated", description: result.message, variant: "destructive" });
        return;
      }
      toast({ title: successMessages[action] });
    });
  }

  const icon = (action: ModerationAction, Icon: typeof Check) =>
    active === action ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Icon className="mr-2 h-4 w-4" />;

  return <div className="flex flex-wrap gap-2 sm:max-w-[260px] sm:justify-end">
    {!contentDeleted && <Button size="sm" variant="destructive" disabled={isPending} onClick={() => run("REMOVE_CONTENT")}>{icon("REMOVE_CONTENT", Trash2)}Remove content</Button>}
    {hasAuthor && !authorSuspended && <Button size="sm" variant="outline" disabled={isPending} onClick={() => run("SUSPEND_AUTHOR")}>{icon("SUSPEND_AUTHOR", Ban)}Suspend author</Button>}
    {hasAuthor && authorSuspended && <Button size="sm" variant="outline" disabled={isPending} onClick={() => run("UNSUSPEND_AUTHOR")}>{icon("UNSUSPEND_AUTHOR", ShieldCheck)}Unsuspend author</Button>}
    <Button size="sm" disabled={isPending} onClick={() => run("RESOLVE")}>{icon("RESOLVE", Check)}Resolve</Button>
    <Button size="sm" variant="outline" disabled={isPending} onClick={() => run("DISMISS")}>{icon("DISMISS", X)}Dismiss</Button>
  </div>;
}
