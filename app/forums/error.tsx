"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ForumError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("Forum route error", error); }, [error]);
  return <div className="mx-auto mt-24 max-w-xl px-4 py-24 text-center"><h1 className="text-2xl font-semibold text-foreground">The discussions could not load</h1><p className="mt-2 text-sm text-muted-foreground">Please try again in a moment.</p><Button onClick={reset} className="mt-6">Try again</Button></div>;
}
