import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import { ForumComposer } from "@/components/ForumComposer";
import { Card } from "@/components/ui/card";

const guidelines = [
  "Remember the human",
  "Be kind and specific",
  "Use spoiler warnings when needed",
  "Search before starting a duplicate discussion",
];

export default function CreateForumPage() {
  return (
    <main className="mx-auto mt-24 mb-32 max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link href="/forums" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"><ArrowLeft className="h-4 w-4" />Back to discussions</Link>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <ForumComposer standalone />
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card className="border-border bg-card/60 p-5">
            <div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary"><ShieldCheck className="h-4 w-4" /></div><h2 className="font-bold text-foreground">Posting basics</h2></div>
            <ul className="mt-5 space-y-3">{guidelines.map((guideline) => <li key={guideline} className="flex gap-3 text-sm leading-5 text-muted-foreground"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{guideline}</li>)}</ul>
          </Card>
        </aside>
      </div>
    </main>
  );
}
