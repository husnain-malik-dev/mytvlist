"use client";

import { Check, Loader2, X } from "lucide-react";
import { useTransition } from "react";
import { resolveModerationReport } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

export function ModerationReportActions({ reportId }: { reportId: string }) {
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  function update(status: "RESOLVED" | "DISMISSED") {
    const formData = new FormData();
    formData.set("reportId", reportId);
    formData.set("status", status);
    startTransition(async () => {
      const result = await resolveModerationReport(formData);
      if (!result.ok) {
        toast({ title: "Report not updated", description: result.message, variant: "destructive" });
        return;
      }
      toast({ title: status === "RESOLVED" ? "Report resolved" : "Report dismissed" });
    });
  }

  return <div className="flex flex-wrap gap-2">
    <Button size="sm" disabled={isPending} onClick={() => update("RESOLVED")}>{isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}Resolve</Button>
    <Button size="sm" variant="outline" disabled={isPending} onClick={() => update("DISMISSED")}><X className="mr-2 h-4 w-4" />Dismiss</Button>
  </div>;
}
