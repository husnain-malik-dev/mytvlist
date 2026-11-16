"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Globe, Lock } from "lucide-react";
import { setListPrivacy } from "@/app/actions";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/use-toast";

export default function ListPrivacyToggle({ initialPrivate }: { initialPrivate: boolean }) {
  const router = useRouter();
  const [isPrivate, setIsPrivate] = useState(initialPrivate);
  const [isPending, startTransition] = useTransition();

  function toggle(next: boolean) {
    const previous = isPrivate;
    setIsPrivate(next);
    const formData = new FormData();
    formData.set("isPrivate", String(next));
    startTransition(async () => {
      const result = await setListPrivacy(formData);
      if (!result.ok) {
        setIsPrivate(previous);
        toast({ title: "Could not update privacy", description: result.message, variant: "destructive" });
        return;
      }
      toast({ title: next ? "Your list is now private" : "Your list is now public" });
      router.refresh();
    });
  }

  return (
    <label className="inline-flex w-fit cursor-pointer items-center gap-3 rounded-full border border-border bg-card/60 px-4 py-2 text-xs font-semibold text-muted-foreground">
      {isPrivate ? <Lock className="h-3.5 w-3.5" aria-hidden="true" /> : <Globe className="h-3.5 w-3.5" aria-hidden="true" />}
      {isPrivate ? "Private list" : "Public list"}
      <Switch checked={isPrivate} onCheckedChange={toggle} disabled={isPending} aria-label="Make my list private" />
    </label>
  );
}
