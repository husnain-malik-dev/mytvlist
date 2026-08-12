import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

type StaticPageShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  lastUpdated?: string;
  children: ReactNode;
};

export function StaticPageShell({
  eyebrow,
  title,
  description,
  lastUpdated,
  children,
}: StaticPageShellProps) {
  return (
    <main className="min-h-screen bg-background pb-20 pt-[72px]">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <header className="border-b border-border/70 py-10 sm:py-14">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to discovery
          </Link>
          <p className="mt-8 text-[10px] font-extrabold uppercase tracking-[0.3em] text-primary">
            {eyebrow}
          </p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold leading-[0.98] tracking-[-0.04em] text-foreground sm:text-6xl">
            {title}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">
            {description}
          </p>
          {lastUpdated && (
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground/70">
              Last updated {lastUpdated}
            </p>
          )}
        </header>

        <article className="w-full py-10 sm:py-14">{children}</article>
      </div>
    </main>
  );
}

export function ContentSection({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
        {title}
      </h2>
      <div className="mt-4 space-y-4 text-sm leading-7 text-muted-foreground [&_li_a]:font-semibold [&_li_a]:text-primary [&_li_a]:underline-offset-4 [&_li_a]:hover:underline [&_p_a]:font-semibold [&_p_a]:text-primary [&_p_a]:underline-offset-4 [&_p_a]:hover:underline">
        {children}
      </div>
    </section>
  );
}

export function ContentCallout({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-primary/25 bg-primary/5 px-5 py-4 text-sm leading-7 text-foreground/80 [&_a]:font-semibold [&_a]:text-primary [&_a]:underline-offset-4 [&_a]:hover:underline">
      {children}
    </div>
  );
}

export function ContentList({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-2 pl-5">{children}</ul>;
}
